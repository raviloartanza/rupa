// Records a theme's preview of each view, and its still, from the built application
// (docs/ARCHITECTURE.md, Previews): npm run previews -- <slug>
// Build first; with RUPA_FIXTURE=1, on the build and here, for the fixture.
//
// The frame's clock is held, so every frame is drawn at its own moment however long it
// takes, which without a graphics card is long. The frames are shared between several
// browsers, each with a graphics process of its own: a share starts by walking the tour up
// to its first frame, drawing nothing on the way, so that all that eases is where it has
// to be.
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";
import { chromium, type Page } from "@playwright/test";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";
import { PREVIEWS } from "../src/previews.ts";
import { homeOf } from "../src/themes/home.ts";
import { allThemes, themeBySlug } from "../src/themes/index.ts";
import { framesOf, shares, type Act } from "./tour.mts";

declare global {
  interface Window {
    /** While set, nothing is drawn to a canvas on the screen. */
    rupaSkip?: boolean;
  }
}

/** Each view's window, in which the page is laid out, and the preview taken of it. */
const view = (viewport: { width: number; height: number }, preview: (typeof PREVIEWS)[keyof typeof PREVIEWS], touch: boolean) => ({
  viewport,
  scale: preview.width / viewport.width,
  touch,
  ...preview,
});
const VIEWS = {
  desktop: view({ width: 1280, height: 800 }, PREVIEWS.desktop, false),
  mobile: view({ width: 390, height: 844 }, PREVIEWS.mobile, true),
};
type View = (typeof VIEWS)[keyof typeof VIEWS];

/** More browsers than this get slower: each draws on several cores already. */
const WORKERS = Math.max(1, Math.min(3, availableParallelism() - 1));
/** The share of pixels that may differ between the frame after the last and the first. */
const SEAM = 0.001;

const run = promisify(execFile);
const name = (frame: number) => `${String(frame).padStart(5, "0")}.png`;

/** Before the page's own code: the clock is held, and the browser says it has a graphics card. */
function hold() {
  window.rupaHeld = true;
  const gl = WebGL2RenderingContext.prototype;
  const ask = gl.getParameter;
  gl.getParameter = function (parameter: number) {
    return parameter === 0x9246 ? "A graphics card" : ask.call(this, parameter);
  };
  // What is drawn to the screen may be left out on the way; what is drawn to a texture may
  // be what the next frame is made from, and never is.
  for (const call of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"] as const) {
    const draw = gl[call] as (this: WebGL2RenderingContext, ...values: number[]) => void;
    Object.assign(gl, {
      [call](this: WebGL2RenderingContext, ...values: number[]) {
        if (window.rupaSkip && ask.call(this, this.FRAMEBUFFER_BINDING) === null) return;
        draw.apply(this, values);
      },
    });
  }
}

const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);

/** The tour's hand: does the acts of a frame to the page. */
function hand(page: Page, view: View) {
  let pointer: [number, number] = [-0.05, 0.5]; // off the window, as before anyone touched it
  let from = pointer;
  let down = false;
  let scroll = [0, 0];
  const move = () => page.mouse.move(pointer[0] * view.viewport.width, pointer[1] * view.viewport.height);

  return async (acts: Act[]) => {
    for (const act of acts) {
      if (act.kind === "move") {
        if (act.start) from = pointer;
        const way = ease(act.progress);
        pointer = [from[0] + (act.to[0] - from[0]) * way, from[1] + (act.to[1] - from[1]) * way];
        await move();
      } else if (act.kind === "down") await page.mouse.down();
      else if (act.kind === "up") await page.mouse.up();
      else if (act.kind === "press") {
        // Under the pointer where it can be seen; a finger leaves no hover, so it only clicks.
        const spot = await page.evaluate(
          ([selector, touch]) => {
            const element = document.querySelector<HTMLElement>(selector as string);
            if (!element) throw new Error(`the tour presses ${selector}, which the page lacks`);
            const box = element.getBoundingClientRect();
            const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
            if (!touch && box.width && x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight) return { x, y };
            element.click();
          },
          [act.selector, view.touch] as const,
        );
        if (!spot) continue;
        pointer = [spot.x / view.viewport.width, spot.y / view.viewport.height];
        await move();
        await page.mouse.down();
        down = true;
      } else if (act.kind === "release") {
        if (down) await page.mouse.up();
        down = false;
      } else {
        if (act.start) {
          scroll = await page.evaluate((to) => {
            const most = document.documentElement.scrollHeight - window.innerHeight;
            const element = typeof to === "string" ? document.querySelector(to) : null;
            if (typeof to === "string" && !element) throw new Error(`the tour scrolls to ${to}, which the page lacks`);
            const goal = element ? element.getBoundingClientRect().top + window.scrollY : (to as number) * most;
            return [window.scrollY, Math.max(0, Math.min(most, goal))];
          }, act.to);
        }
        const top = scroll[0] + (scroll[1] - scroll[0]) * ease(act.progress);
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top);
      }
    }
  };
}

/** Takes the pictures of the frames from `from` to before `to`, in a browser of its own. */
async function record(address: string, view: View, frames: Act[][], [from, to]: [number, number], folder: string) {
  // Without it a headless browser on Linux snaps each letter to whole pixels, and the text of
  // a preview is spaced unevenly; a screen of two pixels to a point does not.
  const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
  try {
    const context = await browser.newContext({ viewport: view.viewport, deviceScaleFactor: view.scale, isMobile: view.touch, hasTouch: view.touch });
    await context.addInitScript(hold);
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(address);
    await page.waitForFunction(() => window.rupaClock, undefined, { timeout: 120_000 });
    // A picture further down has to be there by the time the tour scrolls to it.
    await page.evaluate(() => Promise.all([...document.images].map((image) => ((image.loading = "eager"), image.decode().catch(() => {})))));
    const act = hand(page, view);
    for (let frame = 0; frame < to; frame++) {
      await act(frames[frame]);
      // The last second before the share is drawn, for a theme that leaves trails on its canvas.
      await page.evaluate(
        ([seconds, skip]) => {
          window.rupaSkip = skip as boolean;
          window.rupaClock!.seek(seconds as number);
        },
        [frame / view.fps, frame < from - view.fps] as const,
      );
      // In the device's own pixels, which are the preview's.
      if (frame >= from) await page.screenshot({ path: join(folder, name(frame)), scale: "device" });
    }
    if (errors.length) throw new Error(errors.join("\n"));
  } finally {
    await browser.close();
  }
}

/** The share of pixels of two pictures that visibly differ. */
async function apart(first: string, second: string) {
  const [a, b] = await Promise.all([first, second].map((file) => sharp(file).removeAlpha().raw().toBuffer()));
  let differ = 0;
  for (let i = 0; i < a.length; i += 3) {
    if (Math.abs(a[i] - b[i]) > 12 || Math.abs(a[i + 1] - b[i + 1]) > 12 || Math.abs(a[i + 2] - b[i + 2]) > 12) differ++;
  }
  return differ / (a.length / 3);
}

/** H.264 with its index at the front, no heavier than allowed: coarser until it fits.
    Fine enough at the start that flat colour and the edges of small text stay clean, and
    tuned for drawn pictures, with more of the bits for dark gradients, which band first. */
async function encode(view: View, folder: string, count: number, out: string) {
  for (let quality = 18; quality <= 36; quality += 3) {
    await run(ffmpeg!, [
      "-y", "-framerate", String(view.fps), "-i", join(folder, "%05d.png"), "-frames:v", String(count),
      "-vf", `crop=${view.width}:${view.height}:0:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
      "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", String(quality), "-tune", "animation", "-x264-params", "aq-mode=3",
      "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
      "-movflags", "+faststart", "-an", out,
    ]);
    const data = readFileSync(out);
    if (data.length <= view.most) return { data, quality };
  }
  throw new Error(`the preview stays over ${view.most / 1024 ** 2} MB: calm the theme's movement`);
}

/** The size, rate, and length the encoder reads back from a video. */
async function described(file: string) {
  // Asked to read a file and write nothing, the encoder describes it and ends in error.
  const said: string = await run(ffmpeg!, ["-hide_banner", "-i", file]).then(
    () => "",
    (error: { stderr: string }) => error.stderr,
  );
  const size = said.match(/Video: h264.*?, (\d+x\d+).*?, ([\d.]+) fps/);
  return `${size?.[1]}, ${size?.[2]} fps, ${said.match(/Duration: ([\d:.]+)/)?.[1]}`;
}

/** Puts a file under a name that says what it holds, in place of the one before. */
function keep(folder: string, stem: string, kind: string, data: Buffer) {
  const old = new RegExp(`^${stem}\\.[0-9a-f]{8}\\.${kind}$`);
  for (const found of readdirSync(folder)) if (old.test(found)) rmSync(join(folder, found));
  const file = `${stem}.${createHash("sha256").update(data).digest("hex").slice(0, 8)}.${kind}`;
  writeFileSync(join(folder, file), data);
  return file;
}

/** The last build, served on a port nobody else has. */
async function serve() {
  const port = await new Promise<number>((done) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => done(port));
    });
  });
  const server = spawn(process.execPath, ["scripts/serve.mts"], { env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const origin = `http://127.0.0.1:${port}`;
  for (let tries = 0; tries < 100; tries++) {
    if (await fetch(origin).then((answer) => answer.ok, () => false)) return { origin, stop: () => void server.kill() };
    await sleep(200);
  }
  server.kill();
  throw new Error("the built application did not start");
}

const slug = process.argv[2] ?? "";
const theme = themeBySlug(slug);
if (!theme) {
  console.error(`Name a theme: ${allThemes.map((one) => one.slug).join(", ") || "there is none yet"}`);
  process.exit(1);
}
if (!existsSync(".next/standalone/server.js")) {
  console.error("Run `npm run build` first: the preview is recorded from the built application.");
  process.exit(1);
}

const out = homeOf(slug).previews;
mkdirSync(out, { recursive: true });
const temporary = mkdtempSync(join(tmpdir(), "previews-"));
const server = await serve();
const started = Date.now();
try {
  const address = `${server.origin}/frame/${slug}`;
  if (!(await fetch(address)).ok) throw new Error(`the build has no ${slug}: run \`npm run build\` first`);

  for (const [which, view] of Object.entries(VIEWS)) {
    const began = Date.now();
    const folder = join(temporary, which);
    mkdirSync(folder);
    const frames = framesOf(theme.tour, view.fps, view.touch);
    const count = frames.length - 1;
    // The last share takes one picture more: the frame that has to equal the first.
    const parts = shares(count, WORKERS);
    parts[parts.length - 1][1] = count + 1;
    await Promise.all(parts.map((part) => record(address, view, frames, part, folder)));

    const seam = await apart(join(folder, name(0)), join(folder, name(count)));
    if (seam > SEAM) throw new Error(`${which}: ${(seam * 100).toFixed(2)}% of the picture jumps where the loop closes: the tour must end where it began`);

    const video = join(temporary, `${which}.mp4`);
    const { data, quality } = await encode(view, folder, count, video);
    const still = await sharp(join(folder, name(0)))
      .extract({ left: 0, top: 0, width: view.width, height: view.height })
      .avif({ quality: 62 })
      .toBuffer();
    const files = [keep(out, `${slug}-${which}`, "mp4", data), keep(out, `${slug}-${which}`, "avif", still)];
    console.log(
      `${which}: ${count} frames by ${parts.length} browsers in ${Math.round((Date.now() - began) / 1000)} s; ` +
        `${await described(video)}; video ${Math.round(data.length / 1024)} KB at CRF ${quality}, still ${Math.round(still.length / 1024)} KB; ` +
        `seam ${(seam * 100).toFixed(3)}%\n  ${files.map((file) => join(out, file)).join("\n  ")}`,
    );
  }
  console.log(`Recorded in ${Math.round((Date.now() - started) / 1000)} s. Build again to serve the new files.`);
} finally {
  server.stop();
  rmSync(temporary, { recursive: true, force: true });
}
