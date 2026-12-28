import { describe, expect, it } from "vitest";
import { ANSWER_Z, cellAt, cellsAround, layoutFor, placeOf } from "./layout";
import { focalOf } from "./projection";

describe("layoutFor", () => {
  it("gives a laptop of 1440 by 900 the panel of 720 by 450, 43 apart", () => {
    const layout = layoutFor(1440, 900);
    expect(layout.device).toBe("laptop");
    expect(layout.view).toBe("desktop");
    expect(layout.slab).toEqual({ width: 720, height: 450 });
    expect(layout.pitch).toEqual({ x: 763, y: 493 });
    // The footer's row, 48 px, stands 20 px above the lower edge (DESIGN.md, Footer).
    expect(layout.foot).toBe(900 - 68);
  });

  it("gives a tablet panels of 70% of its width, three rows in view", () => {
    const layout = layoutFor(820, 1180);
    expect(layout.device).toBe("tablet");
    expect(layout.view).toBe("desktop");
    expect(layout.slab.width).toBe(574);
    expect(layout.slab.height).toBe(359);
    expect(layout.centre - layout.pitch.y + layout.slab.height / 2).toBeGreaterThan(0);
    expect(layout.centre + layout.pitch.y - layout.slab.height / 2).toBeLessThan(1180);
  });

  it("stands a phone's panels upright, in the shape of a phone's screen, with its neighbours at all four edges", () => {
    const layout = layoutFor(390, 844);
    expect(layout.device).toBe("phone");
    expect(layout.view).toBe("mobile");
    // 65% of the width, and 9:16 (DESIGN.md, Layout).
    expect(layout.slab).toEqual({ width: 254, height: 452 });
    expect(layout.slab.width / layout.slab.height).toBeCloseTo(9 / 16, 2);
    expect(layout.foot).toBe(844 - 60);
    const { slab, pitch, centre, width } = layout;
    expect(width / 2 - pitch.x + slab.width / 2).toBeGreaterThan(0);
    expect(centre - pitch.y + slab.height / 2).toBeGreaterThan(0);
    expect(centre + pitch.y - slab.height / 2).toBeLessThan(844);
  });

  it("keeps a panel inside a window that is low for its width", () => {
    const layout = layoutFor(1920, 700);
    expect(layout.slab.height).toBeLessThanOrEqual(700 * 0.6);
    expect(layout.slab.width / layout.slab.height).toBeCloseTo(1.6, 1);
    const upright = layoutFor(360, 520);
    expect(upright.centre - upright.slab.height / 2).toBeGreaterThanOrEqual(0);
    expect(upright.centre + upright.slab.height / 2).toBeLessThanOrEqual(upright.foot);
  });
});

// DESIGN.md, Layout: the panel in front stands with its name in the middle of the window,
// clear of the navbar, and on a tablet and a phone of the footer.
describe("the panel in front", () => {
  // The line of its name under it.
  const NAME = 28;
  const SIZES = [
    [1536, 695],
    [1920, 1080],
    [1440, 900],
    [1280, 460],
    [820, 1180],
    [844, 390],
    [428, 926],
    [390, 844],
    [320, 568],
    [375, 548],
    [568, 320],
    [667, 375],
  ];

  it("stands with its name in the middle of the window where there is room", () => {
    for (const [width, height] of [
      [1536, 695],
      [1920, 1080],
      [1440, 900],
      [820, 1180],
      [428, 926],
      [390, 844],
    ]) {
      const { slab, centre } = layoutFor(width, height);
      const [above, below] = [centre - slab.height / 2, height - (centre + slab.height / 2 + NAME)];
      expect(Math.abs(above - below), `${width}x${height}`).toBeLessThanOrEqual(1);
    }
  });

  it("is clear of the navbar as it is drawn where nothing can point, and it comes forward to answer", () => {
    for (const [width, height] of SIZES) {
      const layout = layoutFor(width, height);
      if (layout.device === "laptop") continue;
      const nearer = focalOf(layout) / (focalOf(layout) - ANSWER_Z);
      expect(layout.centre - (layout.slab.height * nearer) / 2, `${width}x${height}`).toBeGreaterThanOrEqual(64);
    }
  });

  it("is clear of the navbar in any window", () => {
    for (const [width, height] of SIZES) {
      const { slab, centre, device } = layoutFor(width, height);
      // Open on a laptop it reaches 76 px down; small, on a tablet and a phone, 64.
      expect(centre - slab.height / 2, `${width}x${height}`).toBeGreaterThanOrEqual(device === "laptop" ? 76 : 64);
    }
  });
});

describe("the footer of a tablet and a phone", () => {
  // A row of 48 px, 12 px above the lower edge (DESIGN.md, Footer).
  const ROW = 60;
  // The name and kinds under the front panel.
  const CAPTION = 56;

  it("lies under the front panel and its name, upright and lying", () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [430, 932],
      [820, 1180],
      [568, 320],
      [667, 375],
      [844, 390],
      [932, 430],
      [1000, 600],
    ]) {
      const { slab, centre, view } = layoutFor(width, height);
      const size = `${width}x${height}`;
      expect(centre + slab.height / 2 + CAPTION, size).toBeLessThanOrEqual(height - ROW);
      expect(centre - slab.height / 2, size).toBeGreaterThanOrEqual(64);
      expect(slab.width / slab.height, size).toBeCloseTo(view === "mobile" ? 9 / 16 : 1.6, 1);
    }
  });

  it("changes nothing where there is room for all", () => {
    expect(layoutFor(390, 844).slab).toEqual({ width: 254, height: 452 });
    expect(layoutFor(820, 1180).slab).toEqual({ width: 574, height: 359 });
    expect(layoutFor(1024, 500).centre).toBe((500 - 28) / 2);
  });
});

describe("places", () => {
  const layout = layoutFor(1440, 900);

  it("shifts every row by part of a column", () => {
    expect(placeOf(layout, 0, 0)).toEqual({ x: 0, y: 0 });
    const below = placeOf(layout, 0, 1);
    expect(below.y).toBe(493);
    expect(below.x).toBeGreaterThan(0);
    expect(below.x).toBeLessThan(763);
  });

  it("finds the cell that stands at or nearest a point", () => {
    for (const [column, row] of [
      [0, 0],
      [3, -2],
      [-40, 57],
    ]) {
      const { x, y } = placeOf(layout, column, row);
      expect(cellAt(layout, x, y)).toEqual({ column, row });
      expect(cellAt(layout, x + layout.pitch.x * 0.2, y - layout.pitch.y * 0.2)).toEqual({ column, row });
    }
  });

  it("lists the cells that reach into a span around a point, and no far one", () => {
    const cells = cellsAround(layout, 5000, -3000, 1000, 700);
    for (const { column, row } of cells) {
      const { x, y } = placeOf(layout, column, row);
      expect(Math.abs(x - 5000)).toBeLessThanOrEqual(1000);
      expect(Math.abs(y + 3000)).toBeLessThanOrEqual(700);
    }
    const here = cellAt(layout, 5000, -3000);
    expect(cells).toContainEqual(here);
    // A row holds two or three places in a span of 2000, and the span holds two or three rows.
    expect(cells.length).toBeGreaterThanOrEqual(4);
    expect(cells.length).toBeLessThanOrEqual(9);
  });
});
