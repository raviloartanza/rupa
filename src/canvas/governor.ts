// Quality by itself (docs/PRD.md, NFR-03): the room is judged second by second while it
// moves. Under 45 frames a second it steps down; when even the lowest step does not hold,
// its owner is told, so that the grid can take over.

type Options = {
  /** The number of the lowest step; the highest is 0. */
  lowest: number;
  /** The frames a second the screen can show at all. */
  refresh: number;
  onStep(step: number): void;
  onGiveUp(): void;
};

const WANTED = 45;
/** Unjudged after a start and after each step: shaders compile and videos begin. */
const GRACE = 1500;
/** A gap longer than this is not a frame but the machine asleep: the slowest of frames are. */
const AWAY = 5000;

export function createGovernor({ lowest, refresh, onStep, onGiveUp }: Options) {
  // A screen held to 30 frames a second (a phone saving power) is not a slow device.
  const floor = Math.min(WANTED, refresh * 0.75);
  let step = 0;
  let last = 0;
  let spent = 0;
  let frames = 0;
  let grace = GRACE;
  let done = false;

  return {
    frame(now: number) {
      const took = last ? now - last : 0;
      last = now;
      if (done || !took || took > AWAY) return;
      if (grace > 0) {
        grace -= took;
        return;
      }
      spent += took;
      frames++;
      if (spent < 1000) return;
      const rate = (frames * 1000) / spent;
      spent = frames = 0;
      if (rate >= floor) return;
      grace = GRACE;
      if (step < lowest) onStep(++step);
      else {
        done = true;
        onGiveUp();
      }
    },
    /** The loop stopped: the time until the next frame is not a frame's. */
    rest() {
      last = 0;
    },
  };
}
