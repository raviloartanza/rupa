import { describe, expect, it } from "vitest";
import { boxAt, createFlightClock, curveOf, shapeOf, type Box } from "./flight";

const laptop = { width: 1536, height: 695 };
const phone = { width: 428, height: 926 };
const radius = 12;

/** Panels as they stand: in the middle, at each side, in a corner, and partly past the window. */
const panels: [string, typeof laptop, Box][] = [
  ["laptop middle", laptop, { x: 490, y: 128, width: 556, height: 348 }],
  ["laptop left", laptop, { x: 12, y: 160, width: 440, height: 275 }],
  ["laptop right", laptop, { x: 1100, y: 160, width: 440, height: 275 }],
  ["laptop top", laptop, { x: 500, y: -90, width: 500, height: 312 }],
  ["laptop bottom corner", laptop, { x: -120, y: 520, width: 440, height: 275 }],
  ["phone middle", phone, { x: 63, y: 214, width: 302, height: 537 }],
  ["phone top right", phone, { x: 330, y: -300, width: 260, height: 462 }],
];

const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const right = (box: Box) => box.x + box.width;
const bottom = (box: Box) => box.y + box.height;
const inside = (outer: Box, inner: Box) => outer.x <= inner.x + 1e-6 && outer.y <= inner.y + 1e-6 && right(outer) >= right(inner) - 1e-6 && bottom(outer) >= bottom(inner) - 1e-6;

describe.each(panels)("the shape that grows from a panel: %s", (_, win, panel) => {
  const shape = shapeOf(panel, win, radius);

  it("starts as the panel itself", () => {
    const { clip, film } = shape(0);
    expect(clip).toEqual(panel);
    expect(film).toEqual({ x: panel.x, y: panel.y, scale: 1 });
  });

  it("ends over the whole window, its round corners past it, the page at its own size", () => {
    const { clip, page } = shape(1);
    expect(inside(clip, { x: 0, y: 0, ...win })).toBe(true);
    // A corner of the window is inside the clip's rounded corner, not cut off by it.
    for (const [cx, cy, x, y] of [
      [clip.x + radius, clip.y + radius, 0, 0],
      [right(clip) - radius, clip.y + radius, win.width, 0],
      [right(clip) - radius, bottom(clip) - radius, win.width, win.height],
      [clip.x + radius, bottom(clip) - radius, 0, win.height],
    ])
      if (Math.abs(x - cx) < radius && Math.abs(y - cy) < radius) expect(Math.hypot(x - cx, y - cy)).toBeLessThanOrEqual(radius);
    expect(page).toEqual({ x: 0, y: 0, scale: 1 });
  });

  it("only ever grows in the window: nothing seen that it has covered is uncovered again", () => {
    const seen = (p: number) => {
      const { clip } = shape(p);
      const x = Math.max(clip.x, 0);
      const y = Math.max(clip.y, 0);
      return { x, y, width: Math.max(0, Math.min(right(clip), win.width) - x), height: Math.max(0, Math.min(bottom(clip), win.height) - y) };
    };
    for (let i = 1; i < steps.length; i++) {
      const before = seen(steps[i - 1]);
      if (before.width > 0 && before.height > 0) expect(inside(seen(steps[i]), before)).toBe(true);
    }
  });

  // A panel that stands past an edge comes to the middle like any other: an end that kept what
  // it had covered outside the window left the film and the canvas's slab beside the middle.
  it("ends with the film in the middle of the window, and all of the window covered by it", () => {
    const { film } = shape(1);
    const box = { x: film.x, y: film.y, width: panel.width * film.scale, height: panel.height * film.scale };
    expect(box.x + box.width / 2).toBeCloseTo(win.width / 2);
    expect(box.y + box.height / 2).toBeCloseTo(win.height / 2);
    expect(inside(box, { x: 0, y: 0, ...win })).toBe(true);
  });

  it("is covered by the film at every moment, which is never stretched", () => {
    for (const p of steps) {
      const { clip, film } = shape(p);
      expect(inside({ x: film.x, y: film.y, width: panel.width * film.scale, height: panel.height * film.scale }, clip)).toBe(true);
    }
  });

  // Its words begin at the left: cut on both sides, "Vesper" read "esper" while the shape was small.
  it("cuts the page at its right side only: the page's left edge stays on the shape's", () => {
    for (const p of steps) {
      const { clip, page } = shape(p);
      expect(page.x).toBeGreaterThanOrEqual(clip.x - 1e-6);
      // The shape ends a few pixels past the window, for its corners: no more than that of ground.
      expect(page.x - clip.x).toBeLessThanOrEqual(5);
    }
  });

  it("is covered by the page wherever it is in the window, but for its corners' few pixels", () => {
    for (const p of steps) {
      const { clip, page } = shape(p);
      const seen = { x: Math.max(clip.x, 0), y: Math.max(clip.y, 0), width: 0, height: 0 };
      seen.width = Math.min(right(clip), win.width) - seen.x;
      seen.height = Math.min(bottom(clip), win.height) - seen.y;
      if (seen.width <= 0 || seen.height <= 0) continue;
      const box = { x: page.x - 5, y: page.y - 5, width: win.width * page.scale + 10, height: win.height * page.scale + 10 };
      expect(inside(box, seen)).toBe(true);
    }
  });
});

describe("the four clips that round its corners", () => {
  it("put the page's own window where the window is, at every moment", () => {
    const [, win, panel] = panels[4];
    for (const p of steps) {
      const { clip, clips } = shapeOf(panel, win, radius)(p);
      const [a, b, c, d, body] = clips.moves;
      // Each is inside the one before, so its place is all of theirs together.
      const at = (n: number) => [a, b, c, d, body].slice(0, n + 1).reduce((sum, move) => ({ x: sum.x + move.x, y: sum.y + move.y }), { x: 0, y: 0 });
      const { width, height } = clips.size;
      expect(at(0)).toEqual({ x: clip.x, y: clip.y });
      expect(at(1).x + width).toBeCloseTo(right(clip));
      expect(at(1).y + height).toBeCloseTo(bottom(clip));
      expect(at(2).x + width).toBeCloseTo(right(clip));
      expect(at(2).y).toBeCloseTo(clip.y);
      expect(at(3).x).toBeCloseTo(clip.x);
      expect(at(3).y + height).toBeCloseTo(bottom(clip));
      expect(at(4).x).toBeCloseTo(0);
      expect(at(4).y).toBeCloseTo(0);
      expect(width).toBeGreaterThanOrEqual(clip.width);
      expect(height).toBeGreaterThanOrEqual(clip.height);
    }
  });
});

describe("a box between two", () => {
  it("moves each edge straight", () => {
    expect(boxAt({ x: 0, y: 0, width: 10, height: 10 }, { x: -10, y: 20, width: 40, height: 10 }, 0.5)).toEqual({ x: -5, y: 10, width: 25, height: 10 });
  });
});

describe("a curve", () => {
  const travel = curveOf("0.6, 0, 0.25, 1");
  it("runs from nothing to all, never back", () => {
    expect(travel(0)).toBe(0);
    expect(travel(1)).toBe(1);
    let last = 0;
    for (const t of steps) {
      const now = travel(t);
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
  });
  it("is the cubic-bezier of its four numbers", () => {
    // Where the bezier's own parameter is a half: x = 3/8 x1 + 3/8 x2 + 1/8, and y likewise.
    const x = 0.375 * 0.6 + 0.375 * 0.25 + 0.125;
    expect(travel(x)).toBeCloseTo(0.375 * 0 + 0.375 * 1 + 0.125, 4);
  });
});

describe("the clock of a flight", () => {
  it("lifts the panel first, then grows it", () => {
    const clock = createFlightClock({ now: 1000, lift: 100, grow: 400, curve: (t) => t });
    expect(clock.state(1000)).toEqual({ at: 0, lift: 0, p: 0 });
    expect(clock.state(1050)).toEqual({ at: 50, lift: 0.5, p: 0 });
    expect(clock.state(1300)).toEqual({ at: 300, lift: 1, p: 0.5 });
    expect(clock.state(9000)).toEqual({ at: 500, lift: 1, p: 1 });
  });

  it("turned back half way, goes back from where it is, and can turn again", () => {
    const clock = createFlightClock({ now: 0, lift: 100, grow: 400, curve: (t) => t });
    clock.turn(-1, 300);
    expect(clock.towards).toBe(-1);
    expect(clock.state(300).p).toBe(0.5);
    expect(clock.state(400).p).toBe(0.25);
    clock.turn(1, 400);
    expect(clock.state(500).p).toBe(0.5);
    expect(clock.end(500)).toBe(700);
    clock.turn(-1, 500);
    expect(clock.end(500)).toBe(800);
    expect(clock.state(5000).at).toBe(0);
  });

  it("starts in the window for the way back", () => {
    const clock = createFlightClock({ now: 0, lift: 100, grow: 400, curve: (t) => t, towards: -1 });
    expect(clock.state(0)).toEqual({ at: 500, lift: 1, p: 1 });
    expect(clock.end(0)).toBe(500);
  });

  it("made held, stands until it is told to go, and can be turned meanwhile", () => {
    const clock = createFlightClock({ now: 0, lift: 100, grow: 400, curve: (t) => t, towards: -1, held: true });
    expect(clock.held).toBe(true);
    expect(clock.state(9000).at).toBe(500);
    clock.turn(1, 1000);
    clock.turn(-1, 2000);
    expect(clock.state(2000).at).toBe(500);
    clock.go(3000);
    expect(clock.held).toBe(false);
    expect(clock.state(3100).at).toBe(400);
    expect(clock.end(3100)).toBe(3500);
  });
});
