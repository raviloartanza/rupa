// Whether the previews that play are keeping up (docs/ARCHITECTURE.md, The canvas). A
// decoder that falls behind drops frames of its videos and leaves the canvas's own rate
// whole, so the judge of that rate never hears of it. Pure: whoever plays gives it the counts.

/** Judged over this long, so that one late picture is not a verdict. */
const WINDOW = 2000;
/** With more than this share of their frames dropped, previews are seen to stutter. */
const MOST_DROPPED = 0.1;
/** Unjudged at the start, after a rest, and after each step: a video drops as it begins. */
const GRACE = 2000;

export function createVideoJudge(onStep: () => void) {
  let most = Infinity;
  let spent = 0;
  let decoded = 0;
  let lost = 0;
  let waiting = GRACE;
  const forget = () => {
    spent = decoded = lost = 0;
  };
  const rest = () => {
    forget();
    waiting = GRACE;
  };

  return {
    /** How many previews may play at once. */
    get most() {
      return most;
    },
    /** What the previews playing now have counted in the milliseconds since the call before. */
    count(milliseconds: number, playing: number, frames: number, dropped: number) {
      // The last one is never taken away: it is the panel in front.
      if (playing < 2) return rest();
      if (waiting > 0) {
        waiting -= milliseconds;
        return;
      }
      spent += milliseconds;
      decoded += frames;
      lost += dropped;
      if (spent < WINDOW) return;
      const behind = decoded > 0 && lost / decoded > MOST_DROPPED;
      forget();
      if (!behind) return;
      most = playing - 1;
      waiting = GRACE;
      onStep();
    },
    /** Call when nothing plays or nothing is seen, so that what was counted is not held against it. */
    rest,
  };
}
