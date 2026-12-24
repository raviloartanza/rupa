// Whether the canvas is started at all (docs/ARCHITECTURE.md, The canvas): not without
// WebGL, on a device that saves data, under forced colours, or where WebGL is drawn in
// software. There the grid and its stills stay.

import { drawnInSoftware } from "../frame/capability";
import type { Bench, CanvasHandle } from "./types";

export type Refusal = "no-webgl" | "saves-data" | "forced-colours" | "software";

type Facts = {
  /** The name of the WebGL 2 renderer, or null where there is none. */
  webgl: string | null;
  savesData: boolean;
  forcedColours: boolean;
  /** A test or the recorder says there is a graphics card. */
  trusted: boolean;
};

export function refusal({ webgl, savesData, forcedColours, trusted }: Facts): Refusal | null {
  if (webgl === null) return "no-webgl";
  if (savesData) return "saves-data";
  if (forcedColours) return "forced-colours";
  if (!trusted && drawnInSoftware(webgl)) return "software";
  return null;
}

/** Set on the window before the page's scripts run, by a test that draws in software. */
declare global {
  interface Window {
    __rupaGraphicsCard?: boolean;
    /** Off where a test draws in software, so that slow frames do not send it to the grid. */
    __rupaGovernor?: boolean;
    /** The canvas, for such a test to look at. */
    __rupaCanvas?: CanvasHandle;
    /** The measuring page's hold on the canvas, on a staging address that asks for it. */
    __rupaBench?: Bench;
  }
}

function webglName(): string | null {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

/** The visitor has asked the browser to save data. */
export const savesData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

let webgl: string | null | undefined;

/** Why the canvas cannot run here, or null where it can. */
export function canvasRefusal(): Refusal | null {
  if (webgl === undefined) webgl = webglName();
  return refusal({
    webgl,
    savesData: savesData(),
    forcedColours: window.matchMedia("(forced-colors: active)").matches,
    trusted: window.__rupaGraphicsCard === true,
  });
}
