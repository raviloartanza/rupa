// The panels that match, gathered into a compact group around the middle
// (DESIGN.md, Layout: Search and filters).

import type { Layout, Point } from "./layout";

export type Gathering = {
  /** Where each match stands from the middle of the group, in the matches' order. */
  offsets: Point[];
  /** How much further back the camera stands, to take the group in. */
  zoom: number;
  /** How far the middle of the view can leave the middle of the group. */
  reach: Point;
};

/** The camera steps back no further than this: past it a panel is too small to read. */
const FURTHEST = { laptop: 1.75, tablet: 1.7, phone: 1.7 };

/** A phone's panel is nearly as tall as its screen, so two rows of them are taken in from
    further back: up to four matches are then whole, and smaller. */
const TWO_ROWS = 2.6;

export function gather(count: number, layout: Layout): Gathering {
  const { device, pitch, slab, width, floorTop } = layout;
  let columns = Math.ceil(Math.sqrt(count));
  if (device === "phone") columns = count < 2 ? 1 : 2;
  if (device === "tablet") columns = count < 3 ? 1 : count < 9 ? 2 : 3;
  const rows = Math.ceil(count / columns);

  // The least room a name and its kinds need, one under the other on a narrow panel.
  // And a few pixels more: the turned columns at the sides are drawn a little taller.
  const gap = Math.max(48, pitch.y - slab.height) + 5;
  const groupWidth = (columns - 1) * pitch.x + slab.width;
  const furthest = device === "phone" && rows === 2 ? TWO_ROWS : FURTHEST[device];
  // The share of the height above the floor that the group may take. A phone keeps more
  // back, because the floating bar lies over the top of it.
  const share = device === "phone" ? 0.78 : 0.82;
  const back = (rowPitch: number) =>
    Math.min(furthest, Math.max(1, groupWidth / (width * 0.9), ((rows - 1) * rowPitch + slab.height) / (floorTop * share)));
  // Seen from further back the rows would close up on the names under them, so they stand
  // further apart by as much.
  const rowPitch = slab.height + gap * back(slab.height + gap * back(pitch.y));
  const zoom = back(rowPitch);
  const groupHeight = (rows - 1) * rowPitch + slab.height;

  const offsets: Point[] = [];
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(columns, count - row * columns);
    for (let i = 0; i < inRow; i++) offsets.push({ x: (i - (inRow - 1) / 2) * pitch.x, y: (row - (rows - 1) / 2) * rowPitch });
  }
  // A short last row would leave the group's weight above the middle.
  const lean = offsets.reduce((sum, at) => sum + at.y, 0) / count;
  for (const at of offsets) at.y -= lean;

  const reach = {
    x: Math.max(0, (groupWidth - width * zoom * 0.9) / 2),
    y: Math.max(0, (groupHeight - floorTop * zoom * share) / 2),
  };
  return { offsets, zoom, reach };
}
