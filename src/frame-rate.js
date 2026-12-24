// The judge of frame rate: second by second, under 45 frames a second it takes the next
// step there is, and says so when there is none left. Pure: whoever draws gives it the time.

const WANTED = 45;
const WINDOW = 1000;

/**
 * @typedef {object} Options
 * @property {number} steps How many steps there are to take.
 * @property {(step: number) => void} onStep Takes a step, numbered from 1.
 * @property {() => void} [onGiveUp] Even with every step taken the rate does not hold; told once.
 * @property {(rate: number) => void} [onRate] Told the rate of each second judged.
 * @property {number} [refresh] The frames a second the screen can show at all.
 * @property {number} [grace] Unjudged at the start and after each step: shaders compile and videos begin.
 * @property {number} [gap] A gap longer than this is not a slow frame: the page was away, or nothing moved.
 */

/** @param {Options} options */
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
