// What the scene does when a device cannot hold its frame rate (PRD, NFR-03): after a
// second under 45 frames a second it steps its quality down, and after another it gives
// way to the drawing. A device that passes its first second is not judged again.

const LEAST = 45;
const WINDOW = 1000;
/** A gap longer than this is not a slow frame: the tab was away, or nothing moved. */
const PAUSE = 250;

/** Returns what to run at after each frame: 0 all of it, 1 a step down, 2 the drawing. */
export function governor() {
  let step = 0;
  let time = 0;
  let frames = 0;
  let passed = false;
  return {
    frame(milliseconds: number) {
      if (passed || step === 2 || milliseconds > PAUSE) return step;
      time += milliseconds;
      frames++;
      if (time >= WINDOW) {
        if ((frames * 1000) / time >= LEAST) passed = true;
        else step++;
        time = frames = 0;
      }
      return step;
    },
  };
}
