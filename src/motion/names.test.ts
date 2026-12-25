import { describe, expect, it } from "vitest";
import { CURVE as CANVAS_CURVE } from "../canvas/motion";
import { CURVE, DURATION, MORPH_AT_MOST } from "./names";

/** How far a `cubic-bezier()` has gone at each thousandth of its time. */
function curve(value: string) {
  const [a, b, c, d] = value.split(",").map(Number);
  const along = (t: number, p: number, q: number) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3;
  return Array.from({ length: 1001 }, (_, step) => {
    let [low, high] = [0, 1];
    while (high - low > 1e-9) {
      const middle = (low + high) / 2;
      if (along(middle, a, c) < step / 1000) low = middle;
      else high = middle;
    }
    return along(low, b, d);
  });
}

// DESIGN.md, Motion, "Soft, not hurried": what makes a movement look rushed is its top speed,
// not its length.
describe("every named curve of the shell and the canvas", () => {
  it.each(Object.entries(CANVAS_CURVE))("%s covers no more than about a third of its way in the first fifth, at no more than about three times its average speed", (_, value) => {
    const way = curve(value);
    expect(way[200]).toBeLessThan(0.36);
    expect(Math.max(...way.slice(1).map((place, step) => (place - way[step]) * 1000))).toBeLessThan(3.2);
  });

  it("holds the shell's curves among the canvas's", () => {
    expect(CANVAS_CURVE).toMatchObject(CURVE);
  });
});

describe("the durations", () => {
  it("are those of DESIGN.md, and as shipped here", () => {
    expect(DURATION).toEqual({ press: 0.16, small: 0.36, breathe: 0.6, light: 0.9, fly: 1.3 });
  });

  it("leave the way between canvas and grid time to be seen whole before it is cut short", () => {
    expect(MORPH_AT_MOST).toBeGreaterThan((DURATION.fly + 2 * DURATION.small) * 1000 + 1000);
  });
});
