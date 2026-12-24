// The judge of frame rate: second by second, under 45 frames a second it takes the next
// step there is, and says so when there is none left. Pure: whoever draws gives it the time.

const WANTED = 45;
const WINDOW = 1000;

/**
 * `steps` there are to take and `onStep` takes each, numbered from 1; `onGiveUp` is told once,
 * when the last did not help, and `onRate` each second's rate. `refresh` is what the screen can
 * show, `grace` goes unjudged at the start and after a step, and a `gap` longer than that is not
 * a slow frame: the page was away, or nothing moved.
 * @param {{ steps: number, onStep(step: number): void, onGiveUp?(): void, onRate?(rate: number): void, refresh?: number, grace?: number, gap?: number }} options
 */
export function createJudge({ steps, onStep, onGiveUp, onRate, refresh = 60, grace = 0, gap = 250 }) {
  // A screen held to 30 frames a second (a phone saving power) is not a slow device.
  const floor = Math.min(WANTED, refresh * 0.75);
  let taken = 0;
  let spent = 0;
  let frames = 0;
  let waiting = grace;
  let done = false;

  return {
    /**
     * Call once a frame with the milliseconds since the frame before.
     * @param {number} milliseconds
     */
    frame(milliseconds) {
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
