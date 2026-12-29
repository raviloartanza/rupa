// Why Safari is sometimes lost on Object Stage in the simulator: its two pages gone between by the
// dock until Safari or a page is lost or twenty ways are done, with one thing taken away. Run on
// demand (.github/workflows/ios-probe.yml), after `npm run build`, on macOS:
//   RUPA_PROBE_TAKE=webgpu node tests/ios/probe.mts
// `nothing` takes nothing away.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { boot, closeSafari, evidence, memory, pause, safari, screenshot, warm } from "./simulator.mts";
import { FRAME, toPage, up } from "./theme-page.mts";

const SLUG = "object-stage", WAYS = 20;
const OUT = "test-results/ios";
const BUILT = "http://127.0.0.1:3100", SITE = "http://127.0.0.1:3101";

/** What each name takes away: by a script or a style in the head of the theme's frame, before
    the scene starts, or by a change of the scene's own built code. */
const TAKEN: Record<string, { script?: string; style?: string; code?: [RegExp, string] }> = {
  nothing: {},
  // A visitor who saves data is shown the still and no scene.
  scene: { script: `Object.defineProperty(navigator, "connection", { value: { saveData: true } })` },
  // three draws the scene with WebGL 2 where there is no WebGPU.
  webgpu: { script: `Object.defineProperty(navigator, "gpu", { value: undefined })` },
  transition: { script: `Document.prototype.startViewTransition = undefined` },
  still: { style: `.still { display: none }` },
  // On a phone the glass is blended, not transmissive: there is no transmission to take.
  multisampling: { code: [/samples:4\b/g, "samples:0"] },
  ratio: { script: `Object.defineProperty(window, "devicePixelRatio", { value: 1 })` },
};
const take = process.env.RUPA_PROBE_TAKE ?? "nothing";
const taken = TAKEN[take];
if (!taken) throw new Error(`nothing is called ${take}: ${Object.keys(TAKEN).join(", ")}`);

/** The build, with that taken from it. */
const proxy = createServer(async (request, reply) => {
  const headers = Object.entries(request.headers).filter(([name]) => !["host", "connection", "accept-encoding"].includes(name));
  const made = await fetch(BUILT + request.url, { headers: headers as [string, string][], redirect: "manual" }).catch(() => null);
  // The server behind may not be listening yet: said as that, and asked again.
  if (!made) return void reply.writeHead(502).end();
  const kind = made.headers.get("content-type") ?? "";
  let body: Buffer | string = Buffer.from(await made.arrayBuffer());
  if (kind.includes("text/html") && request.url!.startsWith("/frame/"))
    // At the head's end, where React passes over what it did not render.
    body = body.toString().replace("</head>", `<script>${taken.script ?? ""}</script><style>${taken.style ?? ""}</style></head>`);
  if (taken.code && kind.includes("javascript") && body.includes("bench-colour.webp")) {
    const code = body.toString();
    console.log(`the scene's code: ${code.match(taken.code[0])?.length ?? 0} places changed`);
    body = code.replace(...taken.code);
  }
  reply.statusCode = made.status;
  made.headers.forEach((value, name) => ["content-encoding", "content-length", "transfer-encoding", "connection"].includes(name) || reply.setHeader(name, value));
  // Kept by nobody: every page and script is this run's.
  reply.setHeader("cache-control", "no-store");
  reply.end(body);
});

mkdirSync(OUT, { recursive: true });
const began = Date.now(), since = () => `after ${Math.round((Date.now() - began) / 1000)} s`;
const server = spawn("node", ["scripts/serve.mts"], { stdio: "inherit" });
proxy.listen(3101, "127.0.0.1");
for (let turn = 0; turn < 60; turn++) {
  await pause(1000);
  if (await fetch(SITE).then((reply) => reply.ok, () => false)) break;
}
const udid = boot();
await warm(udid, SITE);
closeSafari(udid);
const phone = await safari(udid);
let way = 0;
try {
  await phone.open(`${SITE}/themes/${SLUG}`);
  await up(phone);
  const drawnBy = await phone.run<string>(`const frame = document.querySelector("${FRAME}"), canvas = frame.contentDocument.querySelector("[data-scene] canvas");
    return canvas ? (canvas.getContext("webgl2") ? "WebGL 2" : "WebGPU") : "nothing but the still"`);
  console.log(`without ${take}: up, drawn by ${drawnBy} ${since()} [${memory()}]`);
  await pause(3000);
  // As the walk of every theme does: what moves by itself rests. A mark in the page says whether
  // it was loaded again, which Safari does by itself for a page it lost.
  await phone.run(`window.__probe = true; document.querySelector("${FRAME}").contentWindow.postMessage({ type: "rupa:pause", paused: true }, location.origin)`);
  for (way = 1; way <= WAYS; way++) {
    const to = way % 2 ? "docs" : "landing";
    const covered = await toPage(phone, SLUG, to);
    if (!(await phone.run<boolean>(`return !!window.__probe`))) throw new Error("the page was loaded again");
    console.log(`way ${way} to ${to}: ${covered || "well"} ${since()} [${memory()}]`);
  }
  console.log(`without ${take}: ${WAYS} ways, nothing lost`);
} catch (error) {
  console.log(`without ${take}: lost at way ${way}, ${error instanceof Error ? error.message : error} [${memory()}]`);
  screenshot(udid, `${OUT}/${take}-lost.png`);
  process.exitCode = 1;
} finally {
  // Lost or not: a process WebKit ran may have been replaced with nothing to see of it.
  evidence(udid, `${OUT}/${take}-evidence`, began);
  await phone.quit();
  server.kill();
  proxy.close();
}
