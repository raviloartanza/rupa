// Whether this device may start a theme's scene (docs/ARCHITECTURE.md, A scene): never
// without WebGL, on a device that saves data, under forced colours, or where WebGL is
// drawn in software, where it would freeze the page to start and crawl afterwards.

export const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
export const drawnInSoftware = (renderer: string) => SOFTWARE.test(renderer);

type Device = { renderer: string | undefined; savesData: boolean; forcedColours: boolean };

export const mayDraw = ({ renderer, savesData, forcedColours }: Device) =>
  renderer !== undefined && !drawnInSoftware(renderer) && !savesData && !forcedColours;

/** The name of what draws WebGL 2 here, or nothing where nothing does. */
function renderer(): string | undefined {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return;
  const known = context.getExtension("WEBGL_debug_renderer_info");
  const name = known ? String(context.getParameter(known.UNMASKED_RENDERER_WEBGL)) : "";
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

/** The same question, asked of the browser this runs in. Colours and data first: they cost nothing. */
export function thisDevice(): boolean {
  const forcedColours = window.matchMedia("(forced-colors: active)").matches;
  const savesData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (forcedColours || savesData) return false;
  return mayDraw({ renderer: renderer(), savesData, forcedColours });
}
