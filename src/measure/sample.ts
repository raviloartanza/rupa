// How both measuring runs count frames. No page beyond its frame callback.
import { nextFrame, unlessHalted } from "./halt";

export type Sampling = {
  /** Left out after a change, while the drawing settles: at least this long and this many frames. */
  settle: number;
  settleFrames: number;
  /** Counted: at least this long and this many frames. */
  length: number;
  lengthFrames: number;
};

/** Calls `draw` once a frame and returns the time each counted frame took. */
export async function sample(pace: Sampling, halt: AbortSignal, draw: (counted: boolean) => void) {
  const gaps: number[] = [];
  let began: number | undefined;
  let counting: number | undefined;
  let last = 0;
  for (let frames = 0; ; frames++) {
    const now = await unlessHalted(nextFrame(), halt);
    began ??= now;
    if (counting !== undefined) gaps.push(now - last);
    last = now;
    if (counting === undefined && frames >= pace.settleFrames && now - began >= pace.settle) counting = now;
    if (counting !== undefined && gaps.length >= pace.lengthFrames && now - counting >= pace.length) return gaps;
    draw(counting !== undefined);
  }
}
