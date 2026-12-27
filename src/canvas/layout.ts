// What a window of a given size shows: the size of a slab, the places of the lattice and
// where the floor begins (DESIGN.md, Layout, Gallery canvas). Widths follow the
// workspace's three: a phone below 768 px, a tablet below 1024 px, then a laptop.
// Everything is in CSS pixels at the plane of the slab in front.

import { PREVIEWS } from "../previews";

export type Device = "laptop" | "tablet" | "phone";
export type View = "desktop" | "mobile";
export type Cell = { column: number; row: number };
export type Point = { x: number; y: number };

export type Layout = {
  device: Device;
  /** Which preview a slab plays. */
  view: View;
  width: number;
  height: number;
  slab: { width: number; height: number };
  /** From one place to the next: along a row, and from row to row. */
  pitch: Point;
  /** By how much of a column each row stands beyond the one above it. */
  shift: number;
  /** The centre of the slab in front, from the top of the window. */
  centre: number;
  /** Where the floor begins, from the top of the window. */
  floorTop: number;
};

/** A preview's width over its height. */
export const ASPECT: Record<View, number> = {
  desktop: PREVIEWS.desktop.width / PREVIEWS.desktop.height,
  mobile: PREVIEWS.mobile.width / PREVIEWS.mobile.height,
};

/** What stands under the front panel of a tablet and a phone: its name and kinds, and the
    footer's row along the lower edge (DESIGN.md, Footer). */
const UNDER = 56 + 60;

export function layoutFor(width: number, height: number): Layout {
  const device: Device = width < 768 ? "phone" : width < 1024 ? "tablet" : "laptop";
  const view: View = device === "phone" ? "mobile" : "desktop";
  const floorTop = Math.round(height * (device === "phone" ? 0.92 : 0.86));

  let slabWidth: number;
  if (device === "laptop") slabWidth = Math.min(width * 0.5, height * 0.5 * ASPECT.desktop);
  else if (device === "tablet") slabWidth = Math.min(width * 0.7, height * 0.55 * ASPECT.desktop);
  else slabWidth = Math.min(width * 0.65, (floorTop - 72) * ASPECT.mobile);
  slabWidth = Math.round(slabWidth);
  const slab = { width: slabWidth, height: Math.round(slabWidth / ASPECT[view]) };
  /** As low as the foot of the front panel may stand. */
  const low = device === "laptop" ? height : height - UNDER;
  // In a window too low for both, the panel is smaller, an even number of px high so that its
  // middle falls on one.
  const tallest = (low - 8) & ~1;
  if (device !== "laptop" && slab.height > tallest) Object.assign(slab, { width: Math.round(tallest * ASPECT[view]), height: tallest });

  // Room under a slab for its name, and on a phone for a sliver of the row below.
  const gap =
    device === "laptop" ? { x: 48, y: 48 } : device === "tablet" ? { x: 32, y: 44 } : { x: 16, y: 40 };
  if (device === "laptop") gap.x = gap.y = Math.max(32, Math.round(slabWidth * 0.06));

  const middle = device === "phone" ? floorTop / 2 + 2 : height * (device === "laptop" ? 0.435 : 0.45);
  return {
    device,
    view,
    width,
    height,
    slab,
    pitch: { x: slab.width + gap.x, y: slab.height + gap.y },
    shift: device === "phone" ? 0.38 : 0.27,
    centre: Math.min(Math.round(middle), Math.floor(low - slab.height / 2)),
    floorTop,
  };
}

export function placeOf({ pitch, shift }: Layout, column: number, row: number): Point {
  return { x: (column + shift * row) * pitch.x, y: row * pitch.y };
}

export function cellAt(layout: Layout, x: number, y: number): Cell {
  const { pitch, shift } = layout;
  const row = Math.round(y / pitch.y) + 0;
  return { column: Math.round(x / pitch.x - shift * row) + 0, row };
}

/** The cells whose places are within reach of a point, across and up and down. */
export function cellsAround(layout: Layout, x: number, y: number, reachX: number, reachY: number): Cell[] {
  const { pitch, shift } = layout;
  const cells: Cell[] = [];
  for (let row = Math.ceil((y - reachY) / pitch.y); row <= Math.floor((y + reachY) / pitch.y); row++) {
    const first = Math.ceil((x - reachX) / pitch.x - shift * row);
    const last = Math.floor((x + reachX) / pitch.x - shift * row);
    for (let column = first; column <= last; column++) cells.push({ column: column + 0, row: row + 0 });
  }
  return cells;
}
