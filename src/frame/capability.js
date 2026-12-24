// Whether this device may start a scene: never without WebGL 2, on a device that saves
// data, under forced colours, or where WebGL is drawn in software, where a scene would
// freeze the page to start and crawl afterwards.

export const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
/** @param {string} renderer */
export const drawnInSoftware = (renderer) => SOFTWARE.test(renderer);

/** @param {{ renderer: string | undefined; savesData: boolean; forcedColours: boolean }} device */
export const mayDraw = ({ renderer, savesData, forcedColours }) =>
  renderer !== undefined && !drawnInSoftware(renderer) && !savesData && !forcedColours;

/** The name of what draws WebGL 2 here, or nothing where nothing does. */
function renderer() {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return;
  const known = context.getExtension("WEBGL_debug_renderer_info");
  const name = known ? String(context.getParameter(known.UNMASKED_RENDERER_WEBGL)) : "";
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

/** The same question, asked of the browser this runs in. Colours and data first: they cost nothing. */
export function thisDevice() {
  const forcedColours = matchMedia("(forced-colors: active)").matches;
  // @ts-expect-error connection is not in every browser's types.
  const savesData = !!navigator.connection?.saveData;
  if (forcedColours || savesData) return false;
  return mayDraw({ renderer: renderer(), savesData, forcedColours });
}
