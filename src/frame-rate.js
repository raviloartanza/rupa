// Judges the frame rate by the second, on the drawer's time.

const WANTED = 45;
const WINDOW = 1000;
const SLOW = 2; // one alone is a hitch
const STEADY = 10; // full-rate seconds to give a step back
const FAILS = 2; // failed twice, a step stays

/**
 * `onStep` hears how many of the `steps` are now taken, one more or one fewer each time; `onGiveUp`
 * hears once that the last did not help. `refresh` is what the screen can show, `grace` goes
 * unjudged at the start, after a step, and after a rest. One frame longer than `gap` is not a slow
 * one: the page was away, or nothing moved. Such frames one after another are a slow device.
 * @param {{ steps: number, onStep(taken: number): void, onGiveUp?(): void, onRate?(rate: number): void, refresh?: number, grace?: number, gap?: number }} options
 */
export function createJudge({ steps, onStep, onGiveUp, onRate, refresh = 60, grace = 0, gap = 250 }) {
  // A screen held to 30 frames a second (a phone saving power) is not a slow device.
  const floor = Math.min(WANTED, refresh * 0.75);
  const full = Math.min(60, refresh) * 0.95;
  const failed = new Array(steps).fill(0);
  let taken = 0;
  let spent = 0;
  let frames = 0;
  let waiting = grace;
  let slow = 0;
  let steady = 0;
  let done = false;
  let long = false; // whether the frame before was longer than the gap

  const move = (to) => ((taken = to), (slow = steady = 0), (waiting = grace), onStep(taken));

  return {
    /** Call once a frame with the time since the last. @param {number} milliseconds */
    frame(milliseconds) {
      if (done || milliseconds <= 0) return;
      const before = long;
      long = milliseconds > gap;
      if (long && !before) return;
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
      slow = rate < floor ? slow + 1 : 0;
      steady = rate < full ? 0 : steady + 1;
      if (slow >= SLOW) {
        if (taken < steps) {
          failed[taken]++;
          move(taken + 1);
        } else if (onGiveUp) {
          done = true;
          onGiveUp();
        }
      } else if (steady >= STEADY && taken > 0 && failed[taken - 1] < FAILS) move(taken - 1);
    },
    /** Call when the drawing rests, to forget what was counted. */
    rest() {
      long = false;
      spent = frames = slow = steady = 0;
      waiting = grace;
    },
  };
}
