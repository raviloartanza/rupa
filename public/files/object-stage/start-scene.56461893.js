// May a scene start? One drawn in software would freeze the page.

export const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
export const drawnInSoftware = (renderer) => SOFTWARE.test(renderer);

export const mayDraw = ({ renderer, savesData, forcedColours }) =>
  renderer !== undefined && !drawnInSoftware(renderer) && !savesData && !forcedColours;

function renderer() {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return;
  const known = context.getExtension("WEBGL_debug_renderer_info");
  const name = known ? String(context.getParameter(known.UNMASKED_RENDERER_WEBGL)) : "";
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return name;
}

export function thisDevice() {
  const forcedColours = matchMedia("(forced-colors: active)").matches;
  const savesData = !!navigator.connection?.saveData;
  if (forcedColours || savesData) return false;
  return mayDraw({ renderer: renderer(), savesData, forcedColours });
}

// Judges the frame rate by the second, on the drawer's time.

const WANTED = 45;
const WINDOW = 1000;
const SLOW = 2; // one alone is a hitch
const STEADY = 10; // full-rate seconds to give a step back
const FAILS = 2; // failed twice, a step stays

export function createJudge({ steps, onStep, onGiveUp, onRate, refresh = 60, grace = 0, gap = 250 }) {
  // A screen held to 30 frames a second (a phone saving power) is not a slow device.
  const floor = Math.min(WANTED, refresh * 0.75);
  const full = Math.min(60, refresh) * 0.95;
  const failed = new Array(steps).fill(0);
  let taken = 0;
  let spent = 0;
  let frames = 0;
  let waiting = grace;
  let slow = 0;
  let steady = 0;
  let done = false;
  let long = false; // whether the frame before was longer than the gap

  const move = (to) => ((taken = to), (slow = steady = 0), (waiting = grace), onStep(taken));

  return {
    frame(milliseconds) {
      if (done || milliseconds <= 0) return;
      const before = long;
      long = milliseconds > gap;
      if (long && !before) return;
      if (waiting > 0) {
        waiting -= milliseconds;
        return;
      }
      spent += milliseconds;
      frames++;
      if (spent < WINDOW) return;
      const rate = (frames * 1000) / spent;
      spent = frames = 0;
      onRate?.(rate);
      slow = rate < floor ? slow + 1 : 0;
      steady = rate < full ? 0 : steady + 1;
      if (slow >= SLOW) {
        if (taken < steps) {
          failed[taken]++;
          move(taken + 1);
        } else if (onGiveUp) {
          done = true;
          onGiveUp();
        }
      } else if (steady >= STEADY && taken > 0 && failed[taken - 1] < FAILS) move(taken - 1);
    },
    rest() {
      long = false;
      spent = frames = slow = steady = 0;
      waiting = grace;
    },
  };
}

// Starts and looks after any scene.

export function readTokens(names) {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]));
}

const settled = () =>
  new Promise((done) => {
    const quiet = () => (globalThis.requestIdleCallback ? requestIdleCallback(() => done(undefined), { timeout: 1500 }) : setTimeout(done, 200));
    if (document.readyState === "complete") quiet();
    else addEventListener("load", quiet, { once: true });
  });

const refreshRate = () =>
  new Promise((done) => {
    const stamps = [];
    const count = (time) => {
      if (stamps.push(time) < 10) return void requestAnimationFrame(count);
      const gaps = stamps.slice(1).map((stamp, i) => stamp - stamps[i]).sort((a, b) => a - b);
      const gap = gaps[Math.floor(gaps.length / 2)];
      done(gap > 31 && gap < 36 ? 30 : 60);
    };
    requestAnimationFrame(count);
  });

export function startScene(container, load, { files, onRate } = {}) {
  const gone = new AbortController();
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let scene;
  let names = [];
  let judge;
  let resting = false;
  let seen = true;
  let watching = 0;
  let last;

  const tick = (now) => {
    if (last !== undefined) judge?.frame(now - last);
    last = now;
    watching = requestAnimationFrame(tick);
  };
  const unwatch = () => {
    cancelAnimationFrame(watching);
    watching = 0;
    last = undefined;
    judge?.rest();
  };
  const settle = () => {
    if (!scene) return;
    if (seen && !resting && !document.hidden) {
      scene.start();
      if (!watching && !calm.matches) watching = requestAnimationFrame(tick);
    } else {
      scene.stop();
      unwatch();
    }
  };

  // A still shows only where no scene will come, never first.
  const still = () => container.toggleAttribute("data-stilled", true);
  const raise = async () => {
    if (!thisDevice()) return void still();
    await settled();
    const { mount, tokenNames } = await load();
    const refresh = await refreshRate();
    if (gone.signal.aborted) return;
    const given = readTokens(tokenNames);
    const made = await mount(container, given, { files });
    if (gone.signal.aborted) return void made.dispose();
    names = tokenNames;
    scene = made;
    // Taking a look costs much.
    const now = readTokens(names);
    if (names.some((name) => now[name] !== given[name])) scene.update(now);
    const steps = scene.steps ?? [];
    let taken = 0;
    const onStep = (now) => {
      if (now > taken) steps[taken].take();
      else steps[now].undo();
      taken = now;
    };
    // A scene settles in first.
    judge = createJudge({ steps: steps.length, refresh, grace: 2000, onStep, onRate: (rate) => onRate?.(rate, taken) });
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      settle();
    });
    view.observe(container);
    gone.signal.addEventListener("abort", () => view.disconnect());
    document.addEventListener("visibilitychange", settle, { signal: gone.signal });
    settle();
    return made;
  };

  return {
    ready: raise().catch((error) => (still(), void console.error(error))),
    update: () => scene?.update(readTokens(names)),
    rest(on) {
      resting = on;
      settle();
    },
    dispose() {
      gone.abort();
      unwatch();
      scene?.dispose();
      scene = undefined;
    },
  };
}
