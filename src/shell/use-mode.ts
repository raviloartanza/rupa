// The mode as the browser wears it, and how it is changed.
import { MODE_KEY, readMode, type Mode } from "./mode";
import { announce, useClient } from "./use-client";

/** What the root wears now, which stays right when storage is refused. */
const worn = (): Mode => readMode(document.documentElement.dataset.mode);

export const useMode = (): Mode => useClient(worn, "system");

export function setMode(mode: Mode) {
  const apply = () => {
    if (mode === "system") delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = mode;
    try {
      if (mode === "system") window.localStorage.removeItem(MODE_KEY);
      else window.localStorage.setItem(MODE_KEY, mode);
    } catch {
      // A browser that refuses storage still works; it just forgets.
    }
    announce();
  };
  // The light of the whole room changes over time where the browser can, and at once where
  // it cannot or the visitor asks for less motion.
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) apply();
  else document.startViewTransition(apply);
}
