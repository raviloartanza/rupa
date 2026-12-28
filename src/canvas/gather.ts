// The panels that match, gathered into a compact group around the middle
// (DESIGN.md, Layout: Search and filters).

import { NAME, type Layout, type Point } from "./layout";

export type Gathering = {
  /** Where each match stands from the middle of the group, in the matches' order. */
  offsets: Point[];
  /** How much further back the camera stands, to take the group in. */
  zoom: number;
  /** How far the middle of the view can leave the middle of the group. */
  reach: Point;
};

/** The camera steps back no further than this: past it a panel is too small to read. On a
    phone this is as far as two whole rows of two ask, so that up to four matches are whole. */
const FURTHEST = { laptop: 3.2, tablet: 2.6, phone: 2.6 };

/** No more than these stand at once, though a large window would hold them. */
const MOST = { laptop: 15, tablet: 12, phone: 4 };

/** Where the matches are too many to stand at once, this many abreast, or fewer. */
const LONG = { laptop: 5, tablet: 3, phone: 2 };

/** The floating bar lies over this much of the top. */
const BAR = { laptop: 76, tablet: 76, phone: 64 };

/** The room is round, and draws the outer rows of a wide screen's group this much farther
    out than flat arithmetic puts them. */
const ROUND = { laptop: 1.05, tablet: 1.05, phone: 1 };

export function gather(count: number, layout: Layout): Gathering {
  const { device, pitch, slab, width, height, centre, foot } = layout;

  // The least room a name and its kinds need, one under the other on a narrow panel.
  // And a few pixels more: the turned columns at the sides are drawn a little taller.
  const gap = Math.max(48, pitch.y - slab.height) + 5;
  // The height the group may take around its middle, so that its first row stands below the bar
  // and the name under its last above the footer's line.
  const room = (2 * Math.min(centre - BAR[device], foot - NAME - centre)) / ROUND[device];
  /** How far back the camera has to stand for so many abreast to be within the window. */
  const across = (columns: number) => ((columns - 1) * pitch.x + slab.width) / (width * 0.9);
  /** And for so many rows: seen from further back the rows would close up on the names under
      them, so they stand further apart by as much. */
  const down = (rows: number) => (room > (rows - 1) * gap ? (rows * slab.height) / (room - (rows - 1) * gap) : Infinity);
  const whole = (columns: number) => Math.max(1, across(columns), down(Math.ceil(count / columns)));

  let columns = Math.ceil(Math.sqrt(count));
  if (device === "phone") columns = count < 2 ? 1 : 2;
  if (device === "tablet") columns = count < 3 ? 1 : count < 9 ? 2 : 3;
  // Wider than that where it lets the camera stay closer, as in a short window.
  if (device !== "phone") for (let wider = columns + 1; wider <= count; wider++) if (whole(wider) < whole(columns)) columns = wider;

  let zoom = whole(columns);
  const long = count > MOST[device] || zoom > FURTHEST[device];
  if (long) {
    // Too many: the group starts at its first row, and the window's lower edge cuts a row about
    // half way down, so that it is plain that more follow.
    const visible = height - centre + room / 2;
    /** How far back the camera stands for the edge to cut the row after so many at its half. */
    const cutting = (rows: number) => (visible > rows * gap ? ((rows + 0.5) * slab.height) / (visible - rows * gap) : Infinity);
    /** How much of that row is above the edge, from so far back. */
    const shown = (from: number, rows: number) => ((visible - rows * gap) * from) / slab.height - rows;

    // Where no row can be cut so, as in a very low window.
    columns = LONG[device];
    zoom = Math.max(1, across(columns), Math.min(FURTHEST[device], cutting(1)));
    // As many abreast as the width takes with such a cut, and no more rows above it than that
    // asks for, so that the panels stay large.
    search: for (let abreast = LONG[device]; abreast > 0; abreast--) {
      for (let rows = 1; rows < Math.ceil(count / abreast); rows++) {
        const from = Math.max(1, across(abreast), cutting(rows));
        if (from <= FURTHEST[device] && Math.abs(shown(from, rows) - 0.5) < 0.25) {
          [columns, zoom] = [abreast, from];
          break search;
        }
      }
    }
  }

  const rows = Math.ceil(count / columns);
  const rowPitch = slab.height + gap * zoom;
  const groupWidth = (columns - 1) * pitch.x + slab.width;
  const groupHeight = (rows - 1) * rowPitch + slab.height;

  const offsets: Point[] = [];
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(columns, count - row * columns);
    for (let i = 0; i < inRow; i++) offsets.push({ x: (i - (inRow - 1) / 2) * pitch.x, y: (row - (rows - 1) / 2) * rowPitch });
  }
  // A short last row would leave the weight of a group that stands whole above the middle: it
  // is lowered by as much, as far as the footer's line lets it.
  if (!long) {
    const lean = -offsets.reduce((sum, at) => sum + at.y, 0) / count;
    const below = ((foot - NAME - centre) * zoom) / ROUND[device] - groupHeight / 2;
    for (const at of offsets) at.y += Math.max(0, Math.min(lean, below));
  }

  const reach = {
    x: Math.max(0, (groupWidth - width * zoom * 0.9) / 2),
    y: long ? Math.max(0, (groupHeight - room * zoom) / 2) : 0,
  };
  return { offsets, zoom, reach };
}
