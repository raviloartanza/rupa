// The statistics of a run of frames, and what makes a run worthless. No page, no clock.

/** The middle time, and the time one in twenty took longer than, in milliseconds. */
export type Spread = { median: number; worst: number };

export function spread(times: number[]): Spread | undefined {
  if (!times.length) return;
  const sorted = [...times].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const median = sorted.length % 2 ? sorted[Math.floor(middle)] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { median, worst: sorted[Math.ceil(sorted.length * 0.95) - 1] };
}

/** Frames a second over the whole of the time between frames. */
export function rateOf(gaps: number[]): number {
  const spent = gaps.reduce((sum, gap) => sum + gap, 0);
  return spent ? (gaps.length * 1000) / spent : 0;
}

/** A frame: how long it took, and when, in milliseconds from the start of the watch. */
export type Frame = { at: number; ms: number };

export const longest = (frames: Frame[], count: number): Frame[] => [...frames].sort((a, b) => b.ms - a.ms).slice(0, count);

/** What has to stay as it is while the figures are taken. */
export type Surroundings = { hidden: boolean; width: number; height: number; ratio: number; scrolled: number };

/** Why the run that began in `start` gives wrong figures by `now`, or nothing while it does not. */
export function spoiled(start: Surroundings, now: Surroundings): string | undefined {
  if (now.hidden) return "The tab was hidden, or not in front.";
  if (now.width !== start.width || now.height !== start.height) return "The window changed its size.";
  if (now.ratio !== start.ratio) return "The zoom or the screen changed.";
  if (Math.abs(now.scrolled - start.scrolled) > 2) return "The page was scrolled.";
}
