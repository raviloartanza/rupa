// The frame's clock, held (docs/ARCHITECTURE.md, Previews). Whoever holds it, the recorder
// or a test, says what moment it is: the theme's motion and scene draw that moment, and
// every CSS animation and transition is stopped there too.
import type { Moving } from "../themes/modules";

export type Clock = { seek: (seconds: number) => void };

export function heldClock(parts: () => (Moving | undefined)[]): Clock {
  /** The moment each animation began: those there at the start at 0, and one first seen
      later at the moment drawn before, since which whatever set it off has happened. */
  const born = new WeakMap<Animation, number>();
  let last = 0;
  return {
    seek(seconds) {
      for (const part of parts()) part?.seek(seconds);
      // Asked for after the parts have drawn, so that a transition they set off is here.
      for (const animation of document.getAnimations()) {
        if (!born.has(animation)) born.set(animation, last);
        animation.pause();
        animation.currentTime = (seconds - born.get(animation)!) * 1000;
      }
      last = seconds;
    },
  };
}
