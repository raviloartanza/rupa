import { describe, expect, it } from "vitest";
import { layoutFor } from "./layout";
import { bend, boxPose, cover, focalOf, inside, quadOf, radiusOf, TURN, underneath, type Quad } from "./projection";

const flat = { x: 0, y: 0, z: 0, rx: 0, ry: 0 };

describe("bend", () => {
  it("leaves the middle flat", () => {
    const pose = bend(0, 0, 2000);
    for (const value of Object.values(pose)) expect(Math.abs(value)).toBe(0);
  });

  it("turns what is to the side towards the visitor and brings it nearer, by 22 degrees at most", () => {
    const right = bend(600, 0, 2000);
    expect(right.ry).toBeLessThan(0);
    expect(right.z).toBeGreaterThan(0);
    expect(right.x).toBeLessThan(600);
    const far = bend(-5000, 0, 2000);
    expect(far.ry).toBeCloseTo(TURN, 6);
    expect(TURN).toBeCloseTo((22 * Math.PI) / 180, 6);
  });

  it("tips what is above down and what is below up", () => {
    // Offsets are in lattice pixels, where y grows downwards; the room's y grows upwards.
    const above = bend(0, -500, 2000);
    expect(above.y).toBeGreaterThan(0);
    expect(above.rx).toBeGreaterThan(0);
    expect(bend(0, 500, 2000).rx).toBeLessThan(0);
  });
});

describe("quadOf", () => {
  const layout = layoutFor(1440, 900);
  const camera = { focal: focalOf(layout), distance: focalOf(layout), width: 1440, centre: layout.centre };

  it("shows the flat slab in the middle at its size, pixel for pixel", () => {
    const quad = quadOf(flat, layout.slab, camera);
    expect(quad[0].x).toBeCloseTo(360);
    expect(quad[0].y).toBeCloseTo(layout.centre - 225);
    expect(quad[2].x).toBeCloseTo(1080);
    expect(quad[2].y).toBeCloseTo(layout.centre + 225);
  });

  it("shows it smaller from further back", () => {
    const quad = quadOf(flat, layout.slab, { ...camera, distance: camera.focal * 2 });
    expect(quad[1].x - quad[0].x).toBeCloseTo(360);
  });

  it("knows whether a point is on a slab", () => {
    const quad = quadOf(flat, layout.slab, camera);
    expect(inside(quad, { x: 720, y: layout.centre })).toBe(true);
    expect(inside(quad, { x: 361, y: layout.centre - 224 })).toBe(true);
    expect(inside(quad, { x: 359, y: layout.centre })).toBe(false);
    expect(inside(quad, { x: 720, y: layout.centre + 226 })).toBe(false);
  });
});

describe("the neighbours of the panel in front, at rest", () => {
  /** How much of what a panel beside the front one is drawn as stands inside the window. */
  function seen(width: number, height: number) {
    const layout = layoutFor(width, height);
    const focal = focalOf(layout);
    const beside = quadOf(bend(layout.pitch.x, 0, radiusOf(layout)), layout.slab, { focal, distance: focal, width, centre: layout.centre });
    const left = (beside[0].x + beside[3].x) / 2;
    return (width - left) / ((beside[1].x + beside[2].x) / 2 - left);
  }

  it("shows two fifths of each on a laptop, and a fifth on a phone", () => {
    expect(seen(1440, 900)).toBeGreaterThan(0.4);
    expect(seen(390, 844)).toBeGreaterThan(0.2);
  });
});

describe("cover", () => {
  for (const [width, height] of [
    [1440, 900],
    [1440, 700],
    [1200, 900],
    [820, 1180],
    [390, 844],
  ]) {
    // The theme's page shows the preview from its top: the flight must end on the same picture.
    it(`brings a slab to cover a window of ${width} by ${height} from its top, as object-fit cover at top center would`, () => {
      const layout = layoutFor(width, height);
      const focal = focalOf(layout);
      const end = cover(layout);
      const quad = quadOf({ ...flat, y: end.y }, layout.slab, { focal, distance: end.distance, width, centre: layout.centre });
      const shown = { width: quad[1].x - quad[0].x, height: quad[3].y - quad[0].y };
      expect(shown.width).toBeGreaterThanOrEqual(width - 0.01);
      expect(shown.height).toBeGreaterThanOrEqual(height - 0.01);
      expect(Math.min(shown.width - width, shown.height - height)).toBeCloseTo(0, 1);
      expect((quad[0].x + quad[2].x) / 2).toBeCloseTo(width / 2);
      expect(quad[0].y).toBeCloseTo(0);
    });
  }
});

describe("underneath", () => {
  const window_ = { width: 1440, height: 900 };
  const box = (left: number, right: number, bottomLeft: number, bottomRight = bottomLeft): Quad => [
    { x: left, y: bottomLeft - 500 },
    { x: right, y: bottomRight - 500 },
    { x: right, y: bottomRight },
    { x: left, y: bottomLeft },
  ];

  it("stands a name under a panel, as wide as the panel", () => {
    expect(underneath(box(320, 1120, 640), window_)).toEqual({ x: 320, y: 648, width: 800 });
  });

  it("keeps it under the part in sight of a panel that reaches past the window", () => {
    const at = underneath(box(1180, 1900, 640, 700), window_);
    expect(at.x).toBe(1180);
    expect(at.width).toBe(248);
    // Under the edge where it is seen, not under its middle out of sight.
    expect(at.y).toBeGreaterThanOrEqual(660);
    expect(at.y).toBeLessThan(670);
  });

  it("never lets a name leave the window, however little of its panel is in sight", () => {
    for (const quad of [box(1400, 2200, 640), box(-780, 20, 640), box(320, 1120, 1200)]) {
      const at = underneath(quad, window_);
      expect(at.x).toBeGreaterThanOrEqual(12);
      expect(at.x + at.width).toBeLessThanOrEqual(window_.width - 12);
      expect(at.width).toBeGreaterThanOrEqual(180);
      expect(at.y).toBeLessThanOrEqual(window_.height - 44);
    }
  });
});

describe("a box of the window", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    it(`is met exactly by a slab of a window of ${width} by ${height} that stands flat in it`, () => {
      const layout = layoutFor(width, height);
      const focal = focalOf(layout);
      const box = { left: 40, top: 220, width: 300, height: (300 * layout.slab.height) / layout.slab.width };
      const [topLeft, , bottomRight] = quadOf(boxPose(box, layout), layout.slab, { focal, distance: focal, width, centre: layout.centre });
      expect(topLeft.x).toBeCloseTo(box.left);
      expect(topLeft.y).toBeCloseTo(box.top);
      expect(bottomRight.x).toBeCloseTo(box.left + box.width);
      expect(bottomRight.y).toBeCloseTo(box.top + box.height);
    });
  }
});
