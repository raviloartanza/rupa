// The drawings of "How it works" play one after another while its menu is open, go back
// together, and begin again (DESIGN.md, Interface Components: How it works). What the styles
// say of each part is how its step ends, which is what stands under reduced motion.
import { CURVE, DURATION } from "./names";
import { isReduced } from "./reduced";

export type Move = {
  /** The part of a drawing, as it says in `data-how`. */
  part: string;
  step: number;
  from: Keyframe;
  to: Keyframe;
  /** How many seconds into its step it starts, and how long it takes. */
  after?: number;
  length?: keyof typeof DURATION;
};

/** A step has the eye for so long: its movement, and then a look at where it ended. */
const STEP = DURATION.fly + DURATION.breathe;

const settle = `cubic-bezier(${CURVE.settle})`;

/** One round of all the steps, in seconds, and what each part does in it. */
export function timesOf(moves: readonly Move[]) {
  const back = (Math.max(...moves.map((move) => move.step)) + 1) * STEP;
  const cycle = back + DURATION.light + DURATION.breathe;
  const parts = moves.map((move) => {
    const start = move.step * STEP + (move.after ?? 0);
    const end = start + DURATION[move.length ?? "light"];
    const frames: Keyframe[] = [
      { ...move.from, offset: 0 },
      { ...move.from, offset: start / cycle, easing: settle },
      { ...move.to, offset: end / cycle },
      { ...move.to, offset: back / cycle, easing: settle },
      { ...move.from, offset: (back + DURATION.light) / cycle },
      { ...move.from, offset: 1 },
    ];
    return { move, start, end, back, frames };
  });
  return { cycle, parts };
}

/** Sets the drawings under `root` going. Under reduced motion they stay as they end. */
export function playDrawings(root: Element, moves: readonly Move[]): Animation[] {
  if (isReduced()) return [];
  const { cycle, parts } = timesOf(moves);
  return parts.flatMap(({ move, frames }) =>
    [...root.querySelectorAll(`[data-how="${move.part}"]`)].map((element) => element.animate(frames, { duration: cycle * 1000, iterations: Infinity, fill: "both" })),
  );
}
