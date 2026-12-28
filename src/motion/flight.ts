// The camera's way towards a panel and back, as numbers (docs/ARCHITECTURE.md, Flight). No DOM
// and no time of its own, so that it can be asked about any moment.
import { DURATION } from "./names";

/** The way to a panel, in ms: longer than the dark takes to close, so that it is never seen to
    stop. */
export const NEARER = DURATION.dive * 1400;
/** Out again, from the dark: already moving as it is seen, and coming softly to rest. */
export const AWAY = DURATION.fly * 1000;

type Size = { width: number; height: number };

/** How much nearer to a panel of `box` on screen the camera, or the flat page, comes: as much as
    takes the panel nearly to the window's edges, within these. */
export const nearness = (box: Size, view: Size) => Math.min(2.4, Math.max(1.6, 0.92 * Math.min(view.width / box.width, view.height / box.height)));

/** A curve of the four numbers of a cubic-bezier, as `cubic-bezier()` reads them. */
export function curveOf(numbers: string): (t: number) => number {
  const [x1, y1, x2, y2] = numbers.split(",").map(Number);
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let [low, high] = [0, 1];
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (at(x1, x2, middle) < t) low = middle;
      else high = middle;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

export type Leg = ReturnType<typeof createLeg>;

/**
 * One movement along a way that runs from 0 to 1, from `from` to `to` in `duration` ms. From
 * rest it follows `curve`. With a `speed` of its own, in ways a millisecond, as where it was
 * turned while moving, it keeps that speed at the start and comes to rest at `to`.
 */
export function createLeg({ now, from, speed = 0, to, duration, curve }: { now: number; from: number; speed?: number; to: number; duration: number; curve: (t: number) => number }) {
  const moving = Math.abs(speed) > 1e-7;
  const at = (time: number) => {
    const s = Math.min(1, Math.max(0, (time - now) / duration));
    if (!moving) return from + (to - from) * curve(s);
    // A cubic of its ends and the speed at them, the second of which is nothing.
    const here = from * (2 * s ** 3 - 3 * s ** 2 + 1) + speed * duration * (s ** 3 - 2 * s ** 2 + s) + to * (3 * s ** 2 - 2 * s ** 3);
    return Math.min(1, Math.max(0, here));
  };
  return {
    at,
    /** How fast it goes at `time`, in ways a millisecond. */
    speed: (time: number) => at(time + 0.5) - at(time - 0.5),
    done: (time: number) => time - now >= duration,
  };
}
