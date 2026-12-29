// How a run waits, and what stops it: whatever would make its figures wrong.
import { spoiled, type Surroundings } from "./figures";

/** The promise, or the reason of the halt if that comes first: a hidden tab draws no frame. */
export function unlessHalted<T>(promise: Promise<T>, halt: AbortSignal): Promise<T> {
  return new Promise((done, fail) => {
    const stop = () => fail(new Error(String(halt.reason)));
    if (halt.aborted) return stop();
    halt.addEventListener("abort", stop, { once: true });
    promise.then(done, fail).finally(() => halt.removeEventListener("abort", stop));
  });
}

export const nextFrame = () => new Promise<number>((done) => requestAnimationFrame(done));
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const surroundings = (element: HTMLElement): Surroundings => ({
  hidden: document.visibilityState === "hidden",
  width: element.clientWidth,
  height: element.clientHeight,
  ratio: window.devicePixelRatio,
  touch: window.matchMedia("(pointer: coarse)").matches,
});

/** A position this near the one asked for is that one, in px: browsers round. */
const NEAR = 2;
/** The longest a place is waited for, in frames, and how many in a row the page has to stand there. */
const WAIT = 120;
const STILL = 3;

/** Halts the run once the tab, the width, or the zoom is not as it was, with what is measured
    as `element`. The scroll is the run's own, which moves the page by `scroll` or `stand`: the
    visitor cannot move it, so a position other than the one asked for is put right and never a
    reason to halt. A browser that scrolls in another process may report a position late, or go
    back to an older one for a moment. */
export function watchSurroundings(element: HTMLElement, halt: AbortController) {
  const start = surroundings(element);
  let asked = window.scrollY;
  let strayed = 0;
  /** While the run waits for the page to come to a place, the way there is not the page straying. */
  let moving = false;
  /** How far the page stands from where it was asked to be; the worst of it is kept. */
  const off = () => {
    const far = Math.abs(window.scrollY - asked);
    if (!moving) strayed = Math.max(strayed, far);
    return far;
  };
  const ask = () => window.scrollTo({ top: asked, behavior: "instant" });
  const putRight = () => {
    if (off() > NEAR) ask();
  };
  const check = () => {
    const why = spoiled(start, surroundings(element));
    if (why) halt.abort(why);
  };
  for (const [target, type] of [[document, "visibilitychange"], [window, "resize"]] as const) target.addEventListener(type, check, { signal: halt.signal });
  window.addEventListener("scroll", putRight, { signal: halt.signal });
  check();

  const scroll = (top: number) => {
    off(); // whether the page held where it was asked before
    asked = top;
    ask();
    off();
  };
  return {
    scroll,
    /** Where the page really stands. */
    where() {
      off();
      return window.scrollY;
    },
    /** The furthest the page was seen from where it was asked to be, in px. */
    strayed: () => strayed,
    /** Asks for `top` and waits until the page stands there; false where it never does. A jump may
        be a whole page long, and a browser that scrolls in another process tells of it late. */
    async stand(top: number) {
      off();
      moving = true;
      try {
        asked = top;
        ask();
        for (let frame = 0, there = 0; frame < WAIT && there < STILL; frame++) {
          await unlessHalted(nextFrame(), halt.signal);
          there = off() > NEAR ? 0 : there + 1;
          if (!there) ask();
        }
      } finally {
        moving = false;
      }
      return off() <= NEAR;
    },
  };
}
