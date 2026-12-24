// The mode as the browser wears it, and how it is changed.
import { pressThrough } from "../motion/press";
import { MODE_KEY, readMode, type Mode } from "./mode";
import { announce, useClient } from "./use-client";

/** The last choice made here, which stands before the root has changed to it. */
let chosen: Mode | undefined;

/** The choice, or what the root wears, which stays right when storage is refused. */
const current = (): Mode => chosen ?? readMode(document.documentElement.dataset.mode);

export const useMode = (): Mode => useClient(current, "system");

/** The change of light that is under way, which a press turns round rather than cutting. */
let lighting:
  | {
      /** The light it goes to. */
      dark: boolean;
      /** What is to stand once it is over. */
      apply: () => void;
      drawn: boolean;
      back: boolean;
    }
  | undefined;

const isDark = (mode: Mode) => mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

const spreading = () => document.getAnimations().filter((animation) => (animation.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"));

export function setMode(mode: Mode) {
  // Said at once: a radio whose value waits for the transition springs back under the finger.
  chosen = mode;
  announce();
  const apply = () => {
    if (mode === "system") delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = mode;
    try {
      if (mode === "system") window.localStorage.removeItem(MODE_KEY);
      else window.localStorage.setItem(MODE_KEY, mode);
    } catch {
      // A browser that refuses storage still works; it just forgets.
    }
  };
  // The light of the whole room changes over time where the browser can, and at once where
  // it cannot or the visitor asks for less motion.
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const dark = isDark(mode);
  if (lighting) {
    lighting.apply = apply;
    if (!lighting.drawn) return;
    // Back to where it came from, the same light runs backwards, and what stands is changed
    // once it is over; to where it goes, it runs on.
    const back = dark !== lighting.dark;
    if (back !== lighting.back) spreading().forEach((animation) => animation.reverse());
    lighting.back = back;
    if (!back) apply();
    return;
  }
  const under = { dark, apply, drawn: false, back: false };
  lighting = under;
  const transition = document.startViewTransition(() => {
    under.apply();
    under.dark = isDark(current());
    under.drawn = true;
  });
  const over = () => {
    if (under.back) under.apply();
    if (lighting === under) lighting = undefined;
  };
  pressThrough(transition);
  void transition.ready.then(
    () => Promise.all(spreading().map((animation) => animation.finished)).then(over, over),
    over,
  );
}
