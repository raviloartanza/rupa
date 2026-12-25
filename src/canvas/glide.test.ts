import { describe, expect, it } from "vitest";
import { approach, rubber, settleAt, soften, spring, velocityOf } from "./glide";
import { layoutFor, placeOf } from "./layout";

describe("spring", () => {
  it("starts where it is, with the speed it has, and comes to rest at its aim", () => {
    const start = spring(100, 500, 400, 8, 0);
    expect(start.x).toBeCloseTo(100);
    expect(start.v).toBeCloseTo(500);
    const end = spring(100, 500, 400, 8, 3);
    expect(end.x).toBeCloseTo(400, 3);
    expect(end.v).toBeCloseTo(0, 3);
  });

  it("is an ordinary run-out when it is thrown exactly as far as its aim", () => {
    // Speed 900 with a time constant of a third of a second runs 300.
    const half = spring(0, 900, 300, 3, Math.LN2 / 3);
    expect(half.x).toBeCloseTo(150);
    expect(half.v).toBeCloseTo(450);
  });
});

describe("rubber", () => {
  it("leaves what is within the edges alone", () => {
    expect(rubber(40, -100, 100, 300)).toBe(40);
  });

  it("gives way past an edge, ever less, and never by more than the room it has", () => {
    const a = rubber(200, -100, 100, 300);
    const b = rubber(300, -100, 100, 300);
    expect(a).toBeGreaterThan(100);
    expect(a).toBeLessThan(200);
    expect(b - a).toBeLessThan(a - 100);
    expect(rubber(1e9, -100, 100, 300)).toBeLessThanOrEqual(400);
    expect(rubber(-200, -100, 100, 300)).toBeCloseTo(-a);
  });
});

describe("velocityOf", () => {
  it("is the speed over the last moments of a drag", () => {
    const samples = [0, 16, 32, 48, 64, 80].map((t) => ({ t, x: t * 2, y: -t }));
    const v = velocityOf(samples, 80);
    expect(v.x).toBeCloseTo(2000);
    expect(v.y).toBeCloseTo(-1000);
  });

  it("is nothing when the hand rested before it let go", () => {
    const samples = [0, 16, 32].map((t) => ({ t, x: t * 2, y: 0 }));
    expect(velocityOf(samples, 400)).toEqual({ x: 0, y: 0 });
    expect(velocityOf([], 0)).toEqual({ x: 0, y: 0 });
  });
});

describe("approach", () => {
  it("closes the same share of the way in the same time, however the frames fall", () => {
    const once = approach(0, 100, 0.1, 0.1);
    const twice = approach(approach(0, 100, 0.05, 0.1), 100, 0.05, 0.1);
    expect(once).toBeCloseTo(twice);
    expect(once).toBeGreaterThan(60);
  });
});

describe("soften", () => {
  it("starts from rest, and is there in the time given without rushing", () => {
    let [value, aim] = [0, 0];
    const way = Array.from({ length: 90 }, () => ([value, aim] = soften(value, aim, 1, 0.01, 0.9))[0]);
    expect(way[0]).toBeLessThan(0.01);
    expect(way[17]).toBeLessThan(0.36); // the first fifth of its time
    expect(Math.max(...way.slice(1).map((place, step) => (place - way[step]) * 90))).toBeLessThan(3.1);
    expect(way[89]).toBeGreaterThan(0.97);
  });
});

describe("settleAt", () => {
  const layout = layoutFor(390, 844);
  const { pitch } = layout;

  it("comes to the place nearest to where the throw would end", () => {
    const projected = { x: pitch.x * 2.1, y: 10 };
    expect(settleAt(layout, { x: 0, y: 0 }, projected)).toEqual(placeOf(layout, 2, 0));
  });

  it("moves one place on for a short swipe that means it", () => {
    expect(settleAt(layout, { x: 0, y: 0 }, { x: pitch.x * 0.25, y: 0 })).toEqual(placeOf(layout, 1, 0));
    expect(settleAt(layout, { x: 0, y: 0 }, { x: -pitch.x * 0.25, y: 0 })).toEqual(placeOf(layout, -1, 0));
    expect(settleAt(layout, { x: 0, y: 0 }, { x: 0, y: pitch.y * 0.2 })).toEqual(placeOf(layout, 0, 1));
  });

  it("goes back for a touch that barely moved it", () => {
    expect(settleAt(layout, { x: 0, y: 0 }, { x: pitch.x * 0.05, y: -pitch.y * 0.04 })).toEqual(placeOf(layout, 0, 0));
  });
});
