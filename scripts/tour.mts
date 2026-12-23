// A theme's tour (theme.ts) as what the recorder does at each frame. Nothing here knows a
// browser: where the pointer is and how far the page can scroll are the recorder's to ask.
import type { Step } from "../src/engine/types.ts";

export type Act =
  /** The pointer is this far along its way, 0 to 1, to the point; `start` says it sets out now. */
  | { kind: "move"; to: [number, number]; progress: number; start: boolean }
  | { kind: "down" }
  | { kind: "up" }
  /** The pointer goes to the element and presses it; `release` lets go. */
  | { kind: "press"; selector: string }
  | { kind: "release" }
  | { kind: "scroll"; to: string | number; progress: number; start: boolean };

/** How long a press stays down, in seconds. */
const PRESS = 0.12;

/**
 * The acts of every frame from 0 to the tour's end, both included: the last one is the
 * frame that has to equal the first. A finger's screen has no pointer that only hovers.
 */
export function framesOf(tour: readonly Step[], fps: number, touch: boolean): Act[][] {
  const end = tour.find((step) => "end" in step);
  if (!end) throw new Error("the tour has no end step");
  const count = Math.round(end.at * fps);
  const frames: Act[][] = Array.from({ length: count + 1 }, () => []);
  /** The first frame at or after a moment. */
  const frameAt = (seconds: number) => Math.ceil(seconds * fps - 1e-6);
  const act = (frame: number, what: Act) => {
    if (frame >= 0 && frame < count) frames[frame].push(what);
  };
  /** Every frame of a stretch, with how far along it is. */
  const over = (at: number, seconds: number, each: (frame: number, progress: number, start: boolean) => void) => {
    const first = frameAt(at);
    const last = Math.max(first, frameAt(at + seconds));
    for (let frame = first; frame <= last; frame++) {
      each(frame, seconds ? Math.min(1, Math.max(0, (frame - at * fps) / (seconds * fps))) : 1, frame === first);
    }
    return { first, last };
  };

  for (const step of tour) {
    if ("move" in step) {
      if (touch && !step.held) continue;
      const span = step.over ?? 0;
      if (step.held) act(frameAt(step.at), { kind: "down" });
      const { last } = over(step.at, span, (frame, progress, start) => act(frame, { kind: "move", to: step.move, progress, start }));
      if (step.held) act(last, { kind: "up" });
    } else if ("press" in step) {
      act(frameAt(step.at), { kind: "press", selector: step.press });
      act(frameAt(step.at + PRESS), { kind: "release" });
    } else if ("scroll" in step) {
      over(step.at, step.over, (frame, progress, start) => act(frame, { kind: "scroll", to: step.scroll, progress, start }));
    }
  }
  return frames;
}

/** Frames 0 to count, cut into one run for each worker: [from, to) pairs. */
export function shares(count: number, workers: number): [number, number][] {
  const cuts = Array.from({ length: Math.min(workers, count) + 1 }, (_, i) => Math.ceil((i * count) / Math.min(workers, count)));
  return cuts.slice(1).map((to, i) => [cuts[i], to]);
}
