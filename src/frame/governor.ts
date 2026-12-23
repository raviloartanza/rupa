// The one judge of frame rate for every scene (PRD, NFR-03): second by second, under 45
// frames a second it takes the next step a theme's scene names, for the rest of the visit.

const LEAST = 45;
const WINDOW = 1000;
/** A gap longer than this is not a slow frame: the page was away, or nothing moved. */
const GAP = 250;

export function governor(steps: (() => void)[]) {
  let taken = 0;
  let time = 0;
  let frames = 0;
  const rest = () => void (time = frames = 0);
  return {
    /** Call once a frame with the milliseconds since the frame before. */
    frame(milliseconds: number) {
      if (milliseconds > GAP) return;
      time += milliseconds;
      frames++;
      if (time < WINDOW) return;
      if ((frames * 1000) / time < LEAST && taken < steps.length) steps[taken++]();
      rest();
    },
    /** Call when the scene rests, so that what was counted before is not held against it. */
    rest,
  };
}
