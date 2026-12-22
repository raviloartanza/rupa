// When the drawing turns into the scene (docs/ARCHITECTURE.md, The rail scene): at the
// visitor's first movement, once the page is usable, and never under reduced motion, on a
// device that saves data, over colours the visitor has forced, or without a graphics card
// to draw WebGL with. Nothing of the
// scene is fetched before that.
import type { SceneOptions } from "./scene";

const MOVEMENTS = ["pointermove", "pointerdown", "touchstart", "keydown", "wheel", "scroll"] as const;

/** Once a visit: the drawing has turned to metal, or the device could not keep it up. */
let turned = false;
let gaveUp = false;

const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Drawn in software, the scene would freeze the page to start and crawl afterwards. */
export const drawnInSoftware = (renderer: string) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);

function hasGraphicsCard() {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return false;
  const known = context.getExtension("WEBGL_debug_renderer_info");
  const software = !!known && drawnInSoftware(String(context.getParameter(known.UNMASKED_RENDERER_WEBGL)));
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !software;
}

/** Waits for its moment, then brings the scene; returns what takes it down again. */
export function liveRail(gallery: HTMLElement, { push }: Pick<SceneOptions, "push">) {
  // A canvas keeps its own colours where the visitor has asked for theirs.
  if (gaveUp || savesData() || window.matchMedia("(forced-colors: active)").matches) return () => {};
  const waiting = new AbortController();
  let gone = false;
  let dispose = () => {};

  async function bring(from?: number) {
    waiting.abort();
    if (document.readyState !== "complete") await new Promise((loaded) => window.addEventListener("load", loaded, { once: true }));
    if (gone || !hasGraphicsCard()) return;
    const { startScene } = await import("./scene");
    if (gone) return;
    turned = true;
    dispose = startScene(gallery, { from, push, onGiveUp: () => void (gaveUp = true) });
  }

  if (turned) void bring();
  else {
    const first = (event: Event) => {
      // A finger, a pointer, or else the middle of the rail.
      const touch = (event as TouchEvent).touches?.[0];
      void bring(touch?.clientX ?? (event as PointerEvent).clientX ?? window.innerWidth / 2);
    };
    for (const type of MOVEMENTS) window.addEventListener(type, first, { signal: waiting.signal, passive: true, capture: true });
  }

  return () => {
    gone = true;
    waiting.abort();
    dispose();
  };
}
