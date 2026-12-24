// The device a run is measured on, as both measuring pages report it.

export const matches = (query: string) => window.matchMedia(query).matches;
export const savesData = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** A time of the page's clock, counted from the moment its document began to arrive: the
    time a password takes to type before that is not in it. */
export function sinceArrival(time: number) {
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return time - (navigation?.responseStart ?? 0);
}

/** The name WebGL gives for the graphics card. */
export function webglName() {
  const context = document.createElement("canvas").getContext("webgl2", { powerPreference: "high-performance" });
  if (!context) return "no WebGL 2";
  const known = context.getExtension("WEBGL_debug_renderer_info");
  const name = String(context.getParameter(known ? known.UNMASKED_RENDERER_WEBGL : context.RENDERER));
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

type Lines = [string, string][];
/** What a page has to say of itself, at the places it takes among the device's own lines. */
type Own = { named?: Lines; drawing?: Lines; canvas?: Lines; form?: Lines };

export async function describeDevice(idle: number, { named = [], drawing = [], canvas = [], form = [] }: Own = {}): Promise<Lines> {
  type Battery = { charging: boolean; level: number };
  const nav = navigator as Navigator & { getBattery?: () => Promise<Battery>; deviceMemory?: number };
  const battery = await nav.getBattery?.().catch(() => undefined);
  const onOff = (on: boolean) => (on ? "on" : "off");
  return [
    ...named,
    ["Graphics card, as WebGL names it", webglName()],
    ...drawing,
    ["Screen frame rate, with nothing drawing", `${Math.round(idle)} a second`],
    ["Screen", `${window.screen.width}x${window.screen.height}, pixel ratio ${window.devicePixelRatio}`],
    ["Window", `${window.innerWidth}x${window.innerHeight}, ${Math.round(window.innerWidth * window.devicePixelRatio)}x${Math.round(window.innerHeight * window.devicePixelRatio)} device pixels`],
    ...canvas,
    ["Pointer", `${matches("(pointer: coarse)") ? "touch" : "mouse or trackpad"}, ${navigator.maxTouchPoints} touch points`],
    ...form,
    ["Processor threads", String(navigator.hardwareConcurrency ?? "not told")],
    ["Memory", nav.deviceMemory ? `${nav.deviceMemory} GB or more` : "not told"],
    ["Battery", battery ? `${battery.charging ? "charging" : "on battery"}, ${Math.round(battery.level * 100)}%` : "this browser does not say"],
    ["Held by a power saver", idle < 35 ? "likely: the page gets about 30 frames a second with nothing drawing" : "no sign in the frame rate (a saver that only slows the graphics card cannot be seen from a page)"],
    ["Data saver, reduced motion, forced colours", `${onOff(savesData())}, ${onOff(matches("(prefers-reduced-motion: reduce)"))}, ${onOff(matches("(forced-colors: active)"))}`],
    ["Browser", navigator.userAgent],
  ];
}
