// Starts a scene and looks after it. It serves any scene.
import { createJudge } from "../frame-rate.js";
import { thisDevice } from "./capability.js";

/** The custom properties a scene names, as the root has them now. @param {string[]} names */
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

/** The frames a second this screen shows: 30 where a phone saving its battery holds it there. */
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

/**
 * Starts the scene, where this device can draw it, and looks after it; where it cannot, shows the still.
 * @param {HTMLElement} container Holds the still, hidden until it has data-stilled; the scene draws here.
 * @param {() => Promise<any>} load Fetches the scene's module.
 * @param {{ files?: string, onRate?: (rate: number, stepsTaken: number) => void }} [options]
 */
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

  // The still shows only where no scene will come: none is shown first and then taken away.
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
    /** The scene once it runs, or nothing where none does: the still stands, and the console says why. */
    ready: raise().catch((error) => (still(), void console.error(error))),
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
