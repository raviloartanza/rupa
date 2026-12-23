// The mode as the browser wears it, and how it is changed.
import { MODE_KEY, readMode, type Mode } from "./mode";
import { announce, useClient } from "./use-client";

/** The last choice made here, which stands before the root has changed to it. */
let chosen: Mode | undefined;

/** The choice, or what the root wears, which stays right when storage is refused. */
const current = (): Mode => chosen ?? readMode(document.documentElement.dataset.mode);

export const useMode = (): Mode => useClient(current, "system");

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
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) apply();
  else document.startViewTransition(apply);
}
