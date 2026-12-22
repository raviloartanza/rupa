// The arithmetic of the rail. A position is how far the rail has travelled: 0 as it
// hangs at first, growing as the panels move to the left.

export type Box = { left: number; width: number };

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The blow a passing pointer gives a hanger, in degrees a second, by its pace in pixels a second. */
export const nudge = (pace: number) => -Math.sign(pace || 1) * clamp(Math.abs(pace) * 0.04, 12, 40);

/** For each panel, the position that puts it in the middle of the view. */
export const centres = (items: readonly Box[], view: number) => items.map(({ left, width }) => left + width / 2 - view / 2);

/** How far the rail travels: to its end, and far enough to put any panel in the middle. */
export function bounds(items: readonly Box[], track: number, view: number) {
  const at = centres(items, view);
  if (!at.length) return { min: 0, max: 0 };
  return { min: Math.min(0, at[0]), max: Math.max(0, track - view, at[at.length - 1]) };
}

/** The index of the position nearest to this one, or -1 when there is none. */
export const nearest = (positions: readonly number[], position: number) =>
  positions.reduce((best, at, i) => (best < 0 || Math.abs(at - position) < Math.abs(positions[best] - position) ? i : best), -1);
