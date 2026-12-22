// What only the browser knows: the address and what is stored. The page is built with a
// stand-in value and takes the real one as soon as it runs.
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

/** Call after writing the address or the storage, so that what reads them looks again. */
export function announce() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener("storage", listener);
  };
}

export const useClient = <Value extends string>(read: () => Value, server: Value) =>
  useSyncExternalStore(subscribe, read, () => server);
