// The one judge of frame rate (docs/PRD.md, NFR-03), for a theme's scene and for the canvas:
// second by second, under 45 frames a second it takes the next step there is, and says so
// when there is none left. Pure: whoever draws gives it the time.

const WANTED = 45;
const WINDOW = 1000;

type Options = {
  /** How many steps there are to take. */
  steps: number;
  /** Takes a step, numbered from 1. */
  onStep(step: number): void;
  /** Even with every step taken the rate does not hold; told once. */
  onGiveUp?(): void;
  /** Told the rate of each second judged. */
  onRate?(rate: number): void;
  /** The frames a second the screen can show at all. */
  refresh?: number;
  /** Unjudged at the start and after each step: shaders compile and videos begin. */
  grace?: number;
  /** A gap longer than this is not a slow frame: the page was away, or nothing moved. */
  gap?: number;
};

export function createJudge({ steps, onStep, onGiveUp, onRate, refresh = 60, grace = 0, gap = 250 }: Options) {
  // A screen held to 30 frames a second (a phone saving power) is not a slow device.
  const floor = Math.min(WANTED, refresh * 0.75);
  let taken = 0;
  let spent = 0;
  let frames = 0;
  let waiting = grace;
  let done = false;

  return {
    /** Call once a frame with the milliseconds since the frame before. */
    frame(milliseconds: number) {
      if (done || milliseconds <= 0 || milliseconds > gap) return;
      if (waiting > 0) {
        waiting -= milliseconds;
        return;
      }
      spent += milliseconds;
      frames++;
      if (spent < WINDOW) return;
      const rate = (frames * 1000) / spent;
      spent = frames = 0;
      onRate?.(rate);
      if (rate >= floor) return;
      waiting = grace;
      if (taken < steps) onStep(++taken);
      else if (onGiveUp) {
        done = true;
        onGiveUp();
      }
    },
    /** Call when the drawing rests, so that what was counted before is not held against it. */
    rest() {
      spent = frames = 0;
    },
  };
}
