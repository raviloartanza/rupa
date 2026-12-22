// The arithmetic of the seam: where the thread runs, how much of it has been sewn when
// the needle is at a height, and how far that has sewn a step's drawing together.

export type Point = { x: number; y: number };
/** A place along the thread: how far along it, and how far down the page. */
export type Sample = { at: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** From the top, through every stop in turn, to the foot, leaving and arriving downwards. */
export function threadPath(from: Point, stops: readonly Point[], to: Point) {
  let last = from;
  let d = `M${from.x} ${from.y}`;
  for (const next of [...stops, to]) {
    const half = (next.y - last.y) / 2;
    d += ` C${last.x} ${last.y + half} ${next.x} ${next.y - half} ${next.x} ${next.y}`;
    last = next;
  }
  return d;
}

/** The length of thread that lies above a height; samples run along the thread, downwards. */
export function lengthTo(samples: readonly Sample[], y: number) {
  const below = samples.findIndex((sample) => sample.y > y);
  if (below === 0) return 0;
  if (below < 0) return samples.at(-1)?.at ?? 0;
  const [before, after] = [samples[below - 1], samples[below]];
  return before.at + ((y - before.y) / (after.y - before.y)) * (after.at - before.at);
}

/** How much of a drawing is sewn, from 0 to 1, with the needle's height inside it. */
export const sewnAt = (needle: number, box: { top: number; height: number }) => clamp((needle - box.top) / box.height, 0, 1);
