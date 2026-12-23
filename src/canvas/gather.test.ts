import { describe, expect, it } from "vitest";
import { gather } from "./gather";
import { layoutFor } from "./layout";

const laptop = layoutFor(1440, 900);
const phone = layoutFor(390, 844);

describe("gather", () => {
  it("puts the only match in the middle, at its own size", () => {
    expect(gather(1, laptop)).toEqual({ offsets: [{ x: 0, y: 0 }], zoom: 1, reach: { x: 0, y: 0 } });
  });

  it("gathers a few around the middle and steps back until all are in sight", () => {
    for (const [count, layout] of [
      [2, laptop],
      [4, laptop],
      [2, phone],
      [4, phone],
    ] as const) {
      const { offsets, zoom } = gather(count, layout);
      expect(offsets).toHaveLength(count);
      expect(offsets.reduce((sum, at) => sum + at.x, 0)).toBeCloseTo(0);
      expect(offsets.reduce((sum, at) => sum + at.y, 0)).toBeCloseTo(0);
      for (const at of offsets) {
        expect(Math.abs(at.x) + layout.slab.width / 2).toBeLessThanOrEqual((layout.width / 2) * zoom);
        expect(Math.abs(at.y) + layout.slab.height / 2).toBeLessThanOrEqual((layout.height / 2) * zoom);
      }
    }
  });

  it("never lets two slabs overlap, and keeps the order of the matches row by row", () => {
    for (const layout of [laptop, layoutFor(820, 1180), phone]) {
      for (let count = 2; count <= 15; count++) {
        const { offsets } = gather(count, layout);
        for (let i = 0; i < count; i++) {
          for (let j = i + 1; j < count; j++) {
            const apart = Math.abs(offsets[i].x - offsets[j].x) >= layout.slab.width || Math.abs(offsets[i].y - offsets[j].y) >= layout.slab.height;
            expect(apart, `${count} at ${layout.width}: ${i} and ${j}`).toBe(true);
            expect(offsets[j].y).toBeGreaterThanOrEqual(offsets[i].y);
          }
        }
      }
    }
  });

  it("leaves as much room on screen between rows as between places, for a name under each", () => {
    for (const layout of [laptop, layoutFor(820, 1180), phone]) {
      for (const count of [4, 9, 15]) {
        const { offsets, zoom } = gather(count, layout);
        const rows = [...new Set(offsets.map((at) => Math.round(at.y)))].sort((a, b) => a - b);
        const onScreen = (rows[1] - rows[0] - layout.slab.height) / zoom;
        expect(onScreen, `${count} at ${layout.width}`).toBeGreaterThanOrEqual(layout.pitch.y - layout.slab.height - 3);
      }
    }
  });

  it("shows up to four matches whole on a phone, below the bar and above the floor", () => {
    for (const layout of [phone, layoutFor(360, 640), layoutFor(430, 932)]) {
      for (const count of [2, 3, 4]) {
        const { offsets, zoom, reach } = gather(count, layout);
        const where = `${count} at ${layout.width}x${layout.height}`;
        for (const at of offsets) {
          // The floating bar is 56 px high and lies over the top.
          expect(layout.centre + (at.y - layout.slab.height / 2) / zoom, where).toBeGreaterThanOrEqual(64);
          expect(layout.centre + (at.y + layout.slab.height / 2) / zoom, where).toBeLessThanOrEqual(layout.floorTop);
          expect(Math.abs(at.x / zoom) + layout.slab.width / zoom / 2, where).toBeLessThanOrEqual(layout.width / 2);
        }
        expect(reach.x, where).toBeCloseTo(0);
        expect(reach.y, where).toBeCloseTo(0);
      }
    }
  });

  it("ends the canvas at the group's edges: more than the window holds can be moved to, and no further", () => {
    const { offsets, zoom, reach } = gather(15, laptop);
    expect(zoom).toBeGreaterThan(1);
    expect(zoom).toBeLessThanOrEqual(1.75);
    expect(reach.y).toBeGreaterThan(0);
    const lowest = Math.max(...offsets.map((at) => at.y));
    expect(reach.y).toBeLessThanOrEqual(lowest);
  });
});
