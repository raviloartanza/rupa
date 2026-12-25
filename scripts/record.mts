// What the recorders of pictures share (previews.mts, stills.mts): the page held still, the
// built application served, and each file named by what it holds.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

declare global {
  interface Window {
    /** While set, nothing is drawn to a canvas on the screen. */
    rupaSkip?: boolean;
  }
}

/** Before the page's own code: the clock is held, and the browser says it has a graphics card. */
export function hold() {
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

/** Puts a file under a name that says what it holds, in place of the one before. */
export function keep(folder: string, stem: string, kind: string, data: Buffer) {
  const old = new RegExp(`^${stem}\\.[0-9a-f]{8}\\.${kind}$`);
  for (const found of readdirSync(folder)) if (old.test(found)) rmSync(join(folder, found));
  const file = `${stem}.${createHash("sha256").update(data).digest("hex").slice(0, 8)}.${kind}`;
  writeFileSync(join(folder, file), data);
  return file;
}

/** The last build, served on a port nobody else has. */
export async function serve() {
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

/** The page's text with each still's new name in place of the one it named before. */
export const named = (source: string, files: string[]) =>
  files.reduce((text, file) => text.replace(new RegExp(file.replace(/\.[0-9a-f]{8}\.(\w+)$/, "\\.[0-9a-f]{8}\\.$1"), "g"), file), source);
