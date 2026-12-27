import { describe, expect, it } from "vitest";
import { cellAt, cellsAround, layoutFor, placeOf } from "./layout";

describe("layoutFor", () => {
  it("gives a laptop of 1440 by 900 the panel of 720 by 450, 43 apart, on a floor of 14%", () => {
    const layout = layoutFor(1440, 900);
    expect(layout.device).toBe("laptop");
    expect(layout.view).toBe("desktop");
    expect(layout.slab).toEqual({ width: 720, height: 450 });
    expect(layout.pitch).toEqual({ x: 763, y: 493 });
    expect(layout.floorTop).toBe(774);
    // The front slab and the line under it stand whole above the floor.
    expect(layout.centre + layout.slab.height / 2 + 24).toBeLessThanOrEqual(layout.floorTop);
  });

  it("gives a tablet panels of 70% of its width, three rows in view", () => {
    const layout = layoutFor(820, 1180);
    expect(layout.device).toBe("tablet");
    expect(layout.view).toBe("desktop");
    expect(layout.slab.width).toBe(574);
    expect(layout.slab.height).toBe(359);
    expect(layout.centre - layout.pitch.y + layout.slab.height / 2).toBeGreaterThan(0);
    expect(layout.centre + layout.pitch.y - layout.slab.height / 2).toBeLessThan(layout.floorTop);
  });

  it("stands a phone's panels upright, in the shape of a phone's screen, with its neighbours at all four edges", () => {
    const layout = layoutFor(390, 844);
    expect(layout.device).toBe("phone");
    expect(layout.view).toBe("mobile");
    // 65% of the width, and 9:16 (DESIGN.md, Layout).
    expect(layout.slab).toEqual({ width: 254, height: 452 });
    expect(layout.slab.width / layout.slab.height).toBeCloseTo(9 / 16, 2);
    expect(layout.floorTop).toBe(776);
    const { slab, pitch, centre, width, floorTop } = layout;
    expect(width / 2 - pitch.x + slab.width / 2).toBeGreaterThan(0);
    expect(centre - pitch.y + slab.height / 2).toBeGreaterThan(0);
    expect(centre + pitch.y - slab.height / 2).toBeLessThan(floorTop);
    expect(centre + slab.height / 2 + 24).toBeLessThanOrEqual(floorTop);
  });

  it("keeps a panel inside a window that is low for its width", () => {
    const layout = layoutFor(1920, 700);
    expect(layout.slab.height).toBeLessThanOrEqual(700 * 0.6);
    expect(layout.slab.width / layout.slab.height).toBeCloseTo(1.6, 1);
    const upright = layoutFor(360, 520);
    expect(upright.centre - upright.slab.height / 2).toBeGreaterThanOrEqual(0);
    expect(upright.centre + upright.slab.height / 2).toBeLessThanOrEqual(upright.floorTop);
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
      expect(centre - slab.height / 2, size).toBeGreaterThanOrEqual(8);
      expect(slab.width / slab.height, size).toBeCloseTo(view === "mobile" ? 9 / 16 : 1.6, 1);
    }
  });

  it("changes nothing where there is room for both", () => {
    expect(layoutFor(390, 844).slab).toEqual({ width: 254, height: 452 });
    expect(layoutFor(820, 1180).slab).toEqual({ width: 574, height: 359 });
    expect(layoutFor(1024, 500).centre).toBe(Math.round(500 * 0.435));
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
