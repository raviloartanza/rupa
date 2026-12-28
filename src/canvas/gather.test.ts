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

  // The line of a name under a panel.
  const NAME = 28;

  it("shows up to four matches whole on a phone, below the bar and above the footer's line", () => {
    for (const layout of [phone, layoutFor(360, 640), layoutFor(430, 932)]) {
      for (const count of [2, 3, 4]) {
        const { offsets, zoom, reach } = gather(count, layout);
        const where = `${count} at ${layout.width}x${layout.height}`;
        for (const at of offsets) {
          // The floating bar is 56 px high and lies over the top.
          expect(layout.centre + (at.y - layout.slab.height / 2) / zoom, where).toBeGreaterThanOrEqual(64);
          expect(layout.centre + (at.y + layout.slab.height / 2) / zoom + NAME, where).toBeLessThanOrEqual(layout.foot);
          expect(Math.abs(at.x / zoom) + layout.slab.width / zoom / 2, where).toBeLessThanOrEqual(layout.width / 2);
        }
        expect(reach.x, where).toBeCloseTo(0);
        expect(reach.y, where).toBeCloseTo(0);
      }
    }
  });

  /** The height of the window the floating bar lies over. */
  const bar = (layout: ReturnType<typeof layoutFor>) => (layout.device === "phone" ? 64 : 76);
  /** Where the panels of a gathering stand on the screen, seen from the top of the group. */
  const seen = (count: number, layout: ReturnType<typeof layoutFor>) => {
    const { offsets, zoom, reach } = gather(count, layout);
    return offsets.map((at) => ({
      top: layout.centre + (at.y + reach.y - layout.slab.height / 2) / zoom,
      bottom: layout.centre + (at.y + reach.y + layout.slab.height / 2) / zoom,
      side: (Math.abs(at.x) + layout.slab.width / 2) / zoom,
    }));
  };

  it("stands up to fifteen matches whole on a laptop, and twelve on a tablet, between the bar and the footer's line", () => {
    for (const [most, layouts] of [
      [15, [laptop, layoutFor(1280, 720), layoutFor(1920, 1080)]],
      [12, [layoutFor(820, 1180), layoutFor(768, 1024)]],
    ] as const) {
      for (const layout of layouts) {
        for (let count = 2; count <= most; count++) {
          const where = `${count} at ${layout.width}x${layout.height}`;
          const { reach } = gather(count, layout);
          expect(reach.x, where).toBeCloseTo(0);
          expect(reach.y, where).toBeCloseTo(0);
          for (const panel of seen(count, layout)) {
            expect(panel.top, where).toBeGreaterThanOrEqual(bar(layout) - 1);
            expect(panel.bottom + NAME, where).toBeLessThanOrEqual(layout.foot);
            expect(panel.side, where).toBeLessThanOrEqual(layout.width / 2);
          }
        }
      }
    }
  });

  // Too many to stand at once: the first are whole, and a row that the window's lower edge
  // cuts says that there are more. Moved to its end, the last row stands clear of the footer.
  it("starts at the first where there are too many, with a row cut by the window's edge", () => {
    for (const [layout, counts] of [
      [laptop, [16, 30]],
      [layoutFor(1920, 1080), [24, 30]],
      [layoutFor(820, 1180), [13, 15, 30]],
      [phone, [5, 9, 15, 30]],
      [layoutFor(360, 640), [5, 15]],
      [layoutFor(430, 932), [5, 15]],
    ] as const) {
      for (const count of counts) {
        const where = `${count} at ${layout.width}x${layout.height}`;
        const panels = seen(count, layout);
        const { offsets, zoom, reach } = gather(count, layout);
        expect(reach.y, where).toBeGreaterThan(0);
        expect(reach.x, where).toBeCloseTo(0);
        expect(panels[0].top, where).toBeGreaterThanOrEqual(bar(layout) - 1);
        expect(panels[0].bottom, where).toBeLessThanOrEqual(layout.foot);
        for (const panel of panels) expect(panel.side, where).toBeLessThanOrEqual(layout.width / 2);
        const cut = panels.find((panel) => panel.top < layout.height && panel.bottom > layout.height);
        expect(cut, where).toBeDefined();
        const shown = (layout.height - cut!.top) / (cut!.bottom - cut!.top);
        expect(shown, where).toBeGreaterThan(0.25);
        expect(shown, where).toBeLessThan(0.85);
        const last = layout.centre + (offsets.at(-1)!.y - reach.y + layout.slab.height / 2) / zoom;
        expect(last + NAME, where).toBeLessThanOrEqual(layout.foot);
      }
    }
  });

  it("ends the canvas at the group's edges: more than the window holds can be moved to, and no further", () => {
    const { offsets, zoom, reach } = gather(30, laptop);
    expect(zoom).toBeGreaterThan(1);
    expect(zoom).toBeLessThanOrEqual(3.2);
    expect(reach.y).toBeGreaterThan(0);
    const lowest = Math.max(...offsets.map((at) => at.y));
    expect(reach.y).toBeLessThanOrEqual(lowest);
  });
});
