// The way through a theme's guide in Safari on iOS itself, on Apple's Simulator: every theme,
// the dock's button from the first screen and from the middle of the page, every entry of the
// contents in turn, and some pressed quickly after one another, each coming to rest with its
// divider behind the contents bar and its heading 40 px below it; then from the gallery into a
// theme and back, and the gallery's own sheet, menus, and pop-up. After `npm run build`, on macOS:
//   node tests/ios/guide-way.mts
//   RUPA_IOS_SHARD=2/3 node tests/ios/guide-way.mts   every third theme, from the second
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";
import { boot, pause, record, safari, screenshot, warm } from "./simulator.mts";

const OUT = "test-results/ios";
const SITE = "http://127.0.0.1:3100";
const FRAME = ".theme-page iframe";
const DOCK = `.dock button[aria-label="Components"]`;

/** One frame of the page: how far the place stands from where it is meant to, where the contents
    are, and how strongly the place is drawn. */
type Seen = { at: number; off: number; bar: string; strength: number };

/** In the frame: writes down, frame by frame, where the place asked for stands, from before the
    press until two seconds after the way it starts has ended. A press is heard as a click, or as
    the dock's word from the page that holds the frame: a runner may be slow to hand it over. */
const FOLLOW = `
  const [id] = arguments;
  const target = document.getElementById(id), bar = document.querySelector(".guide-contents");
  // An entry rests with its band, the divider and one clear row, behind the bar's lower edge. Its
  // heading follows 40 px on: what stands over it in the entry is the band and that much.
  const band = id === "guide" ? 0 : parseFloat(getComputedStyle(target).paddingTop) - 40;
  const walk = window.__walk = { frames: [], moves: [], done: false };
  const from = performance.now();
  let heard = 0, going = 0;
  if (!window.__counted) {
    window.__counted = true;
    const note = (word) => window.__walk.moves.push(Math.round(performance.now() - window.__walk.from) + " ms " + word);
    for (const name of ["scrollTo", "scrollBy"]) {
      const own = window[name].bind(window);
      window[name] = (...all) => {
        const before = scrollY, tall = document.documentElement.scrollHeight;
        own(...all);
        note(name + ": " + Math.round(before) + " to " + Math.round(scrollY) + " of " + tall);
      };
    }
    for (const type of ["touchstart", "pointerdown", "pointerup", "click", "message"])
      addEventListener(type, (event) => {
        if (type === "message" && event.data?.type !== "rupa:guide") return;
        note(type);
        if (type === "click" || type === "message") window.__walk.heard = performance.now();
      }, { capture: true, passive: true });
  }
  walk.from = from;
  const look = () => {
    const now = performance.now(), box = target.getBoundingClientRect(), nav = bar.getBoundingClientRect();
    let strength = 1;
    for (let one = target; one; one = one.parentElement) strength *= Number(getComputedStyle(one).opacity);
    heard ||= walk.heard ? now : 0;
    if ("going" in document.documentElement.dataset) going = now;
    const off = box.top - (id === "guide" ? 0 : nav.bottom - band);
    walk.frames.push({ at: Math.round(now - from), off: Math.round(off * 10) / 10, bar: Math.round(nav.top) + " " + Math.round(nav.bottom), strength: Math.round(strength * 100) / 100 });
    if (window.__walk !== walk) return;
    if (heard ? now - heard < 2500 || now - going < 2000 : now - from < 30000) requestAnimationFrame(look);
    else walk.done = true;
  };
  look();
`;

/** At an entry, once the way is over: how far the lower edge of its divider stands below the
    contents bar, how far its heading does, and which entry the contents name. */
const ARRIVED = `
  const room = document.getElementById(arguments[0]), edge = document.querySelector(".guide-contents").getBoundingClientRect().bottom;
  return {
    divider: room.getBoundingClientRect().top + parseFloat(getComputedStyle(room, "::before").height) - edge,
    heading: room.querySelector("h3").getBoundingClientRect().top - edge,
    named: document.querySelector('.guide-lists a[aria-current="location"]')?.hash.slice(1),
  };
`;

/** In a page: presses what the selector names, and says what was in the way of it, if anything.
    By script: safaridriver's own finger, in this simulator, goes down and does not come up, which
    is a long press and no click. */
const PRESS = `
  const link = document.querySelector(arguments[0]), box = link.getBoundingClientRect();
  const at = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  const covered = at && link.contains(at) ? "" : "covered by " + (at ? at.tagName + " " + at.getAttribute("class") : "nothing");
  link.click();
  return covered;
`;

mkdirSync(OUT, { recursive: true });
const server = spawn("node", ["scripts/serve.mts"], { stdio: "inherit" });
for (let turn = 0; turn < 60; turn++) {
  await pause(1000);
  if (await fetch(SITE).then((reply) => reply.ok, () => false)) break;
}
const udid = boot();
await warm(udid, SITE);
const phone = await safari(udid);
const faults: string[] = [];

/** A picture of the screen, small enough to keep many. */
async function picture(path: string) {
  screenshot(udid, `${path}.png`);
  await sharp(`${path}.png`).resize({ width: 428 }).jpeg({ quality: 80 }).toFile(`${path}.jpg`);
  rmSync(`${path}.png`);
}

async function until(what: string, script: string) {
  for (let turn = 0; turn < 120; turn++) {
    if (await phone.run<boolean>(script)) return;
    await pause(500);
  }
  throw new Error(`${what} did not come`);
}

const up = () => until("the theme", `return !!document.querySelector("${FRAME}")?.contentDocument?.documentElement.hasAttribute("data-ready") && !document.querySelector(".cover:not([data-gone])")`);

/** What is wrong with what was seen: the contents stand still, the place is at rest when all is
    over, and on a way of one press nothing is seen of it but where it was and where it goes. */
function judge(frames: Seen[], { contents, once }: { contents: boolean; once: boolean }) {
  const wrong: string[] = [];
  const near = (one: number, other: number) => Math.abs(one - other) <= 1;
  const [first] = frames, last = frames.at(-1)!;
  if (!near(last.off, 0)) wrong.push(`rests ${last.off}px off`);
  if (last.strength !== 1) wrong.push(`ends drawn at ${last.strength}`);
  const drawn = frames.filter((one) => one.strength > 0);
  if (once) {
    const between = drawn.find((one) => !near(one.off, first.off) && !near(one.off, 0));
    if (between) wrong.push(`seen ${between.off}px off at ${between.at} ms`);
    const arrived = near(first.off, 0) ? -1 : drawn.findIndex((one) => near(one.off, 0));
    const left = arrived < 0 ? undefined : drawn.slice(arrived).find((one) => !near(one.off, 0));
    if (left) wrong.push(`left its place again, to ${left.off}px off at ${left.at} ms`);
  }
  const bars = new Set(frames.map((one) => one.bar));
  if (contents && bars.size > 1) wrong.push(`the contents moved: ${[...bars].join(", ")}`);
  return wrong;
}

/** How many of the screen's own pixels stand above the page, which Safari starts under the
    status bar, and how wide the screen is in them. Read from a mark set well down the page: one at
    its very top Safari would take for the colour of its status bar. */
async function above() {
  const ratio = await phone.run<number>(`const mark = document.body.appendChild(document.createElement("div")); mark.id = "walk-mark";
    mark.style.cssText = "position:fixed;top:200px;left:0;right:0;height:12px;background:#f0f;z-index:2147483647";
    return devicePixelRatio`);
  await pause(1000);
  screenshot(udid, `${OUT}/mark.png`);
  await phone.run(`document.getElementById("walk-mark").remove()`);
  const { data, info } = await sharp(`${OUT}/mark.png`).raw().toBuffer({ resolveWithObject: true });
  rmSync(`${OUT}/mark.png`);
  for (let row = 0; row < info.height; row++) {
    const at = (row * info.width + Math.floor(info.width / 4)) * info.channels;
    if (data[at] > 200 && data[at + 1] < 60 && data[at + 2] > 200) return { pixels: row - 200 * ratio, width: info.width, ratio };
  }
  throw new Error("the page's own top is not to be found on the screen");
}

/** How much the grey of each recorded frame varies, within the rows given: next to nothing where
    they are blank. Sixty frames a second, whatever the recording's own pace. */
function spreads(film: string, rows: { top: number; height: number; width: number }) {
  const [width, height] = [Math.round(rows.width / 6) * 2, Math.round(rows.height / 6) * 2];
  const pixels = execFileSync(
    ffmpeg as unknown as string,
    ["-loglevel", "error", "-i", film, "-vf", `fps=60,crop=iw:${Math.round(rows.height)}:0:${Math.round(rows.top)},scale=${width}:${height},format=gray`, "-f", "rawvideo", "-"],
    { maxBuffer: 1 << 30, timeout: 300_000 },
  );
  const all: number[] = [];
  for (let from = 0; from + width * height <= pixels.length; from += width * height) {
    let sum = 0, squares = 0;
    for (let at = from; at < from + width * height; at++) {
      sum += pixels[at];
      squares += pixels[at] * pixels[at];
    }
    const mean = sum / (width * height);
    all.push(Math.sqrt(Math.max(0, squares / (width * height) - mean * mean)));
  }
  return all;
}

/** The longest run of frames that are blank, in milliseconds. */
const longest = (blank: boolean[]) => {
  let run = 0, most = 0;
  for (const one of blank) most = Math.max(most, (run = one ? run + 1 : 0));
  return Math.round((most * 1000) / 60);
};

/** One theme's walk. */
async function theme(slug: string) {
  const folder = `${OUT}/${slug}`;
  mkdirSync(folder, { recursive: true });
  await phone.open(`${SITE}/themes/${slug}`);
  await up();
  await pause(1000);
  console.log(slug, await phone.run<string>(`const w = document.querySelector("${FRAME}").contentWindow; return w.innerWidth + "x" + w.innerHeight + ", " + navigator.userAgent`));
  let count = 0, pictured = 0;
  // What moves by itself rests, as under the dock's Pause: the simulator draws a theme's scene in
  // software, which leaves a small runner no time for anything else. A way moves all the same.
  await phone.run(`document.querySelector("${FRAME}").contentWindow.postMessage({ type: "rupa:pause", paused: true }, location.origin)`);

  /** Presses, follows the place until it has rested two seconds, and judges what was seen. */
  async function press(label: string, id: string, from: "dock" | "frame", css: string, how = { contents: true, once: true }) {
    await phone.run(FOLLOW, id);
    if (from === "dock") await phone.leave();
    const covered = await phone.run<string>(PRESS, css);
    if (from === "dock") await phone.enter(FRAME);
    await pause(2000);
    await until("the way's end", `return window.__walk.done`);
    const frames = await phone.run<Seen[]>(`return window.__walk.frames`);
    const moves = await phone.run<string[]>(`return window.__walk.moves`);
    const wrong = judge(frames, how);
    if (id !== "guide") {
      const at = await phone.run<{ divider: number; heading: number; named?: string }>(ARRIVED, id);
      if (at.divider > -0.3) wrong.push(`its divider is seen ${at.divider}px below the bar`);
      if (Math.abs(at.heading - 40) > 1) wrong.push(`its heading stands ${at.heading}px below the bar`);
      if (at.named !== id) wrong.push(`the contents name ${at.named}`);
    }
    if (!moves.some((one) => / (click|message)$/.test(one))) wrong.unshift("the press was never heard");
    if (covered) wrong.unshift(`what was pressed was ${covered}`);
    console.log(`${slug} ${label} ${id}: ${wrong.join("; ") || "well"} (${frames.length} frames)`);
    count++;
    if (wrong.length) {
      faults.push(`${slug} ${label} ${id}: ${wrong.join("; ")}`);
      // Every change of what was seen, and every scroll the page made, to read the way by.
      console.log(JSON.stringify(frames.filter((one, turn) => one.off !== frames[turn - 1]?.off || one.strength !== frames[turn - 1]?.strength || one.bar !== frames[turn - 1]?.bar)));
      console.log(moves.join("; "));
    }
    if ((wrong.length && ++pictured <= 4) || label.startsWith("dock")) {
      await phone.leave();
      await picture(`${folder}/${String(count).padStart(2, "0")}-${label.replaceAll(" ", "-")}-${id}`);
      await phone.enter(FRAME);
    }
  }

  await phone.enter(FRAME);
  await press("dock from the first screen", "guide", "dock", DOCK, { contents: false, once: true });

  const groups = await phone.run<{ name: string; entries: string[] }[]>(`
    return [...document.querySelectorAll(".guide-contents-group")].map((group, at) => ({
      name: document.querySelectorAll(".guide-names a")[at].hash.slice(1),
      entries: [...group.querySelectorAll("a")].map((link) => link.hash.slice(1)),
    }));
  `);
  /** A link of the contents, brought into sight in its row, as a finger's swipe would. Its
      selector. */
  const reach = async (row: "names" | "lists", id: string) => {
    const css = `.guide-${row} a[href="#${id}"]`;
    await phone.run(
      `const link = document.querySelector(arguments[0]);
       let row = link.parentElement;
       while (row.scrollWidth <= row.clientWidth && row.parentElement) row = row.parentElement;
       const seen = row.getBoundingClientRect(), box = link.getBoundingClientRect();
       if (box.left < seen.left || box.right > seen.right) row.scrollLeft += box.left - seen.left - (seen.width - box.width) / 2;`,
      css,
    );
    await pause(200);
    return css;
  };

  for (const group of groups) {
    await press("group", group.name, "frame", await reach("names", group.name));
    for (const id of group.entries) await press("entry", id, "frame", await reach("lists", id));
  }
  // Quickly after one another: the last one is where it must end.
  const quick = groups.at(-1)!.entries.slice(0, 3);
  for (const id of quick.slice(0, -1)) await phone.run(PRESS, await reach("lists", id));
  await press("quickly", quick.at(-1)!, "frame", await reach("lists", quick.at(-1)!), { contents: true, once: false });

  // What the screen shows of the contents over a few long ways, recorded. Not over the whole walk:
  // the simulator records at the screen's full size, which a small runner cannot keep up for long.
  await phone.leave();
  const screen = await above();
  const nav = await phone.run<{ top: number; height: number }>(`
    const frame = document.querySelector("${FRAME}"), box = frame.contentDocument.querySelector(".guide-contents").getBoundingClientRect();
    return { top: frame.getBoundingClientRect().top + box.top, height: box.height };
  `);
  const film = `${folder}/way.mov`;
  const video = await record(udid, film);
  try {
    await phone.enter(FRAME);
    for (const at of [0, groups.length - 1, 0])
      await press("recorded", groups[at].name, "frame", await reach("names", groups[at].name));
  } finally {
    // A recording left running would write for good, and the job's upload with it.
    await video.stop();
  }
  try {
    const rows = (top: number, height: number) => ({ top: screen.pixels + top * screen.ratio, height: height * screen.ratio, width: screen.width });
    // The contents stand still through every way, so a frame without them is a layer that WebKit
    // has not drawn yet (WebKit 310087). Under them the page is faded out until the new place is
    // drawn, which a runner that draws in software has taken a second over; a way that did not end
    // by itself is landed by way.ts after two.
    const bar = spreads(film, rows(nav.top, nav.height));
    const usual = bar.toSorted((a, b) => a - b)[Math.floor(bar.length / 2)];
    const under = spreads(film, rows(nav.top + nav.height + 8, 300));
    const seen = { frames: bar.length, contents: longest(bar.map((one) => one < usual / 3)), under: longest(under.map((one) => one < 4)) };
    console.log(`${slug}: ${seen.frames} frames recorded; blank at the longest ${seen.contents} ms in the contents, ${seen.under} ms under them`);
    if (seen.contents) faults.push(`${slug}: the contents blank for ${seen.contents} ms in the recording`);
    if (seen.under > 1500) faults.push(`${slug}: nothing under the contents for ${seen.under} ms in the recording`);
    // As small as a phone's own width: the whole screen's recording is too large to keep.
    execFileSync(ffmpeg as unknown as string, ["-loglevel", "error", "-i", film, "-vf", "scale=428:-2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-fps_mode", "passthrough", `${folder}/way.mp4`], { timeout: 300_000 });
  } catch (error) {
    // Where the simulator gives no recording, the frame's own account is what there is.
    console.log(`${slug}: no recording to read, ${error instanceof Error ? error.message.split("\n")[0] : error}`);
  }
  rmSync(film, { force: true });

  await phone.run(`scrollTo({ top: (scrollY + document.getElementById("guide").getBoundingClientRect().top) / 2, behavior: "instant" })`);
  await pause(2000);
  await press("dock from the middle", "guide", "dock", DOCK, { contents: false, once: true });
  await phone.leave();
}

/** From the gallery into a theme and back again, once. */
async function thereAndBack(slug: string) {
  const card = `a[href="/themes/${slug}"]`;
  await phone.open(SITE);
  await until("the gallery", `return document.readyState === "complete" && !!document.querySelector('${card}')`);
  await pause(1000);
  await phone.run(PRESS, card);
  await up();
  await pause(1000);
  await phone.run(PRESS, `.dock a[aria-label="Back to the gallery"]`);
  await until("the gallery again", `return location.pathname === "/" && !document.querySelector(".theme-page") && !!document.querySelector('${card}')`);
  console.log(`into ${slug} and back: well`);
}

/** The gallery's small sheet, its menus, and "How it works", each opened and closed, with a
    picture of each. */
async function menus() {
  const folder = `${OUT}/menus`;
  mkdirSync(folder, { recursive: true });
  await phone.open(SITE);
  await until("the gallery", `return document.readyState === "complete" && !!document.querySelector(".nav-small")`);
  await pause(2000);
  /** Presses, says what did not come of it, and takes a picture. */
  async function step(label: string, css: string, well: string) {
    const covered = await phone.run<string>(PRESS, css);
    await pause(1200);
    const wrong = [covered && `what was pressed was ${covered}`, !(await phone.run<boolean>(well)) && "it did not come"].filter(Boolean).join("; ");
    console.log(`menus ${label}: ${wrong || "well"}`);
    if (wrong) faults.push(`menus ${label}: ${wrong}`);
    await picture(`${folder}/${label}`);
  }
  const open = (menu: string) => `
    const menu = document.querySelector("${menu}:popover-open");
    if (!menu) return false;
    const box = menu.getBoundingClientRect();
    return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight + 1;`;
  const shut = `return !document.querySelector(".navbar :popover-open")`;
  await step("sheet-open", ".nav-small", `return document.querySelector(".navbar").dataset.open === "true"`);
  for (const menu of ["filter-kind", "filter-mood", "filter-tone", "mode-menu"]) {
    await step(`${menu}-open`, `[popovertarget="${menu}"]`, open(`#${menu}`));
    await step(`${menu}-closed`, `[popovertarget="${menu}"]`, shut);
  }
  await step("how-open", ".nav-how", `return !!document.querySelector("dialog.how[open]")`);
  await step("how-closed", "dialog.how form button", `return !document.querySelector("dialog.how[open]") && document.querySelector(".navbar").dataset.open === "false"`);
}

/** Whatever goes wrong in one walk is told, and the next one is walked all the same. */
async function walk(name: string, way: () => Promise<void>) {
  await way().catch(async (error) => {
    console.log(`${name}: ${error instanceof Error ? error.stack : error}`);
    faults.push(`${name}: ${error instanceof Error ? error.message : error}`);
    screenshot(udid, `${OUT}/${name}-stopped.png`);
    await phone.leave().catch(() => {});
  });
}

// Each runner takes its share of the themes; the way in and back, and the gallery's menus, are
// the first one's.
const [shard, shards] = (process.env.RUPA_IOS_SHARD ?? "1/1").split("/").map(Number);
const slugs = readdirSync("src/themes", { withFileTypes: true })
  .filter((one) => one.isDirectory())
  .map((one) => one.name)
  .sort()
  .filter((_, at) => at % shards === shard - 1);
try {
  for (const slug of slugs) await walk(slug, () => theme(slug));
  if (shard === 1) {
    await walk("there-and-back", () => thereAndBack(slugs[0]));
    await walk("menus", menus);
  }
} finally {
  await phone.quit();
  server.kill();
}
console.log(faults.length ? `\n${faults.length} faults:\n${faults.join("\n")}` : "\nAll well.");
process.exitCode = faults.length ? 1 : 0;
