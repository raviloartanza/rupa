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
  scrolled: window.scrollY,
});

/** Halts the run once the tab, the window, the zoom, or the scroll is not as it was, with what
    is measured as `element`. A run that scrolls the page itself does so by `scroll`. */
export function watchSurroundings(element: HTMLElement, halt: AbortController) {
  const start = surroundings(element);
  const check = () => {
    const why = spoiled(start, surroundings(element));
    if (why) halt.abort(why);
  };
  for (const [target, type] of [[document, "visibilitychange"], [window, "resize"], [window, "scroll"]] as const) target.addEventListener(type, check, { signal: halt.signal });
  check();
  return {
    scroll(top: number) {
      window.scrollTo({ top, behavior: "instant" });
      start.scrolled = window.scrollY;
    },
  };
}
