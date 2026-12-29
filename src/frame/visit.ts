// What a visitor has done on a theme's pages, kept for the visit and gone with a reload. Each page
// of a theme is a part of one frame, so what one writes here another reads as it comes into view.
export function visit<T>(first: T) {
  let value = first;
  const watchers = new Set<(value: T) => void>();
  return {
    read: () => value,
    write(next: (was: T) => T) {
      value = next(value);
      for (const watcher of watchers) watcher(value);
    },
    /** Told now and on every write; returns what ends it. */
    watch(watcher: (value: T) => void) {
      watchers.add(watcher);
      watcher(value);
      return () => void watchers.delete(watcher);
    },
  };
}
