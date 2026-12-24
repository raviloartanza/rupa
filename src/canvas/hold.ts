// Only the nearest previews are held (docs/ARCHITECTURE.md, The canvas): a video, its
// decoder and its texture cost memory, so that what the gallery holds depends on the window
// and never on the number of themes. The canvas and the grid ask the same rule.

export type Candidate = {
  id: number;
  playing: boolean;
  inView: boolean;
  /** How far from the middle it stands, in any one measure; Infinity where it stands nowhere. */
  distance: number;
  /** When it last played or stood, by any clock: the later is the nearer of two that stand nowhere. */
  used: number;
};

/**
 * Which previews keep their video, of those that have one: all that play or are in view, for
 * a preview in view never goes back to its still, and of the others the nearest, up to
 * `limit` in all.
 */
export function toHold(candidates: readonly Candidate[], limit: number): Set<number> {
  const nearest = [...candidates].sort(
    (a, b) => Number(b.playing) - Number(a.playing) || Number(b.inView) - Number(a.inView) || a.distance - b.distance || b.used - a.used,
  );
  const kept = new Set<number>();
  for (const { id, playing, inView } of nearest) if (playing || inView || kept.size < limit) kept.add(id);
  return kept;
}
