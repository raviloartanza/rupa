// Which theme stands where. The canvas is a lattice of places that goes on in every
// direction, each row shifted by part of a column (layout.ts), so a place touches six
// others: two in its row, two in the row above and two below. A pure function of the
// place, so endlessness costs nothing and a place shows the same theme on every visit.

/** A nominal shape of the lattice, for judging which repeats come near each other. */
const SHIFT = 0.25;
const ROW = 0.65;

const strides = new Map<number, number>();

const mod = (value: number, by: number) => ((value % by) + by) % by;

/** How far apart the two nearest places of one theme stand, for a row's stride. */
function spread(count: number, stride: number) {
  let nearest = count;
  for (let row = 1; row <= count; row++) {
    const column = mod(-stride * row, count);
    for (const c of [column, column - count]) nearest = Math.min(nearest, Math.hypot(c + SHIFT * row, ROW * row));
  }
  return nearest;
}

/** By how many themes each row moves on from the one above it. */
function strideFor(count: number) {
  let stride = strides.get(count);
  if (stride !== undefined) return stride;
  stride = 1;
  let best = -1;
  for (let k = 0; k < count; k++) {
    // Along the row a neighbour is one theme on; above, `k` on; above and aside, `k - 1` on.
    if (count > 2 && (mod(k, count) === 0 || mod(k - 1, count) === 0)) continue;
    const value = count > 2 ? spread(count, k) : Number(k === 1);
    if (value > best) [best, stride] = [value, k];
  }
  strides.set(count, stride);
  return stride;
}

/** The index of the theme at a place, among `count` themes. */
export function lattice(column: number, row: number, count: number): number {
  if (count <= 1) return 0;
  return mod(column + strideFor(count) * row, count);
}
