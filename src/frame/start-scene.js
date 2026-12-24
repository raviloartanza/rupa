// What starts a scene and looks after it: it waits for the page to be quiet, hands `mount`
// the values the scene names, rests the scene where it cannot be seen, and takes the
// scene's own steps down on a device that cannot hold its frame rate. It serves any scene.
import { createJudge } from "../frame-rate.js";
import { thisDevice } from "./capability.js";

/**
 * The custom properties a scene names, as the root of the page has them now.
 * @param {string[]} names
 * @returns {Record<string, string>}
 */
export function readTokens(names) {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]));
}

/** Once the page has loaded and is quiet. */
const settled = () =>
  new Promise((done) => {
    const quiet = () => (globalThis.requestIdleCallback ? requestIdleCallback(() => done(undefined), { timeout: 1500 }) : setTimeout(done, 200));
    if (document.readyState === "complete") quiet();
    else addEventListener("load", quiet, { once: true });
  });

/**
 * The frames a second this screen shows: 30 where a phone saving its battery holds it there.
 * @returns {Promise<number>}
 */
const refreshRate = () =>
  new Promise((done) => {
    /** @type {number[]} */
    const stamps = [];
    const count = (/** @type {number} */ time) => {
      if (stamps.push(time) < 10) return void requestAnimationFrame(count);
      const gaps = stamps.slice(1).map((stamp, i) => stamp - stamps[i]).sort((a, b) => a - b);
      const gap = gaps[Math.floor(gaps.length / 2)];
      done(gap > 31 && gap < 36 ? 30 : 60);
    };
    requestAnimationFrame(count);
  });

/**
 * Starts the scene over its still, where this device can draw it, and looks after it.
 * @param {HTMLElement} container The element the scene draws in, already holding the still.
 * @param {() => Promise<any>} load Fetches the scene's module: `() => import("./scene.js")`.
 * @param {object} options
 * @param {string} [options.files] The folder the scene's files are in.
 * @param {(rate: number, stepsTaken: number) => void} [options.onRate] Told each second's frame rate.
 */
export function startScene(container, load, { files, onRate } = {}) {
  const gone = new AbortController();
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {any} */
  let scene;
  /** @type {string[]} */
  let names = [];
  /** @type {ReturnType<typeof createJudge> | undefined} */
  let judge;
  let resting = false;
  let seen = true;
  let watching = 0;
  /** @type {number | undefined} */
  let last;
  let warming = 0;

  const tick = (/** @type {number} */ now) => {
    if (last !== undefined) {
      // The first second of a start is the scene settling in, not the device's measure.
      if (warming < 1000) warming += now - last;
      else judge?.frame(now - last);
    }
    last = now;
    watching = requestAnimationFrame(tick);
  };
  const unwatch = () => {
    cancelAnimationFrame(watching);
    watching = warming = 0;
    last = undefined;
    judge?.rest();
  };
  /** Draws where it can be seen and rests where it cannot: out of view, on a hidden page, or asked to. */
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

  const raise = async () => {
    if (!thisDevice()) return;
    await settled();
    const { mount, tokenNames } = await load();
    const refresh = await refreshRate();
    if (gone.signal.aborted) return;
    const made = await mount(container, readTokens(tokenNames), { files });
    if (gone.signal.aborted) return void made.dispose();
    names = tokenNames;
    scene = made;
    scene.update(readTokens(names)); // the look may have changed while it was on its way
    const steps = scene.steps ?? [];
    let taken = 0;
    judge = createJudge({ steps: steps.length, refresh, onStep: (step) => steps[(taken = step) - 1](), onRate: (rate) => onRate?.(rate, taken) });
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
    /** The scene once it runs, or nothing where none does: the still stands, and the console says why. */
    ready: raise().catch((error) => void console.error(error)),
    /** Call when the look changes: the scene takes the new values. */
    update: () => scene?.update(readTokens(names)),
    /** Rests the scene, or wakes it again: for a page's own pause button. */
    rest(/** @type {boolean} */ on) {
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
