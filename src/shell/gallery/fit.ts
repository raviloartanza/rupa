// The arithmetic of the let-out headline: letters grow and shrink on the width axis,
// and the line keeps its length.

/** A letter's advance in pixels at widths 50, 100, and 150. */
export type Advance = [narrow: number, normal: number, wide: number];

const NARROW = 50;
const WIDE = 150;
/** DESIGN.md: how far from the pointer a letter still lets itself out. */
export const REACH = 220;

const within = (width: number) => Math.min(Math.max(width, NARROW), WIDE);

export const advance = ([narrow, normal, wide]: Advance, width: number) =>
  width <= 100 ? narrow + ((normal - narrow) * (width - 50)) / 50 : normal + ((wide - normal) * (width - 100)) / 50;

/** 1 under the pointer, falling to 0 at the reach. */
export const letOut = (distance: number, reach = REACH) => (1 - Math.min(Math.abs(distance) / reach, 1) ** 2) ** 2;

/**
 * The widths closest to the wanted ones that fill the given length: all are shifted by
 * the same amount, each staying between 50 and 150.
 */
export function fit(letters: readonly Advance[], wanted: readonly number[], length: number): number[] {
  const shifted = (shift: number) => wanted.map((width) => within(width + shift));
  const measure = (widths: number[]) => widths.reduce((sum, width, i) => sum + advance(letters[i], width), 0);
  let low = NARROW - Math.max(...wanted);
  let high = WIDE - Math.min(...wanted);
  // A length the letters cannot reach leaves them all at the end of the axis.
  if (measure(shifted(high)) <= length) return shifted(high);
  if (measure(shifted(low)) >= length) return shifted(low);
  for (let i = 0; i < 30; i++) {
    const middle = (low + high) / 2;
    if (measure(shifted(middle)) < length) low = middle;
    else high = middle;
  }
  return shifted((low + high) / 2);
}
