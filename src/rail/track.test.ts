import { describe, expect, it } from "vitest";
import { bounds, centres, clamp, nearest, nudge } from "./track";

// Three panels of 300, 28 apart, with a margin of 48, seen through 1000.
const items = [
  { left: 48, width: 300 },
  { left: 376, width: 300 },
  { left: 704, width: 300 },
];

describe("positions along the rail", () => {
  it("puts each panel in the middle", () => {
    expect(centres(items, 1000)).toEqual([-302, 26, 354]);
  });

  it("travels far enough to put the first and the last panel in the middle", () => {
    expect(bounds(items, 1052, 1000)).toEqual({ min: -302, max: 354 });
  });

  it("travels to the end of a long rail and never forces a short one away from its start", () => {
    const long = Array.from({ length: 8 }, (_, i) => ({ left: 48 + i * 328, width: 300 }));
    expect(bounds(long, 2692, 1000)).toEqual({ min: -302, max: 1994 });
    expect(bounds([], 0, 1000)).toEqual({ min: 0, max: 0 });
  });

  it("finds the nearest panel and keeps within the ends", () => {
    expect(nearest(centres(items, 1000), 0)).toBe(1);
    expect(nearest(centres(items, 1000), -5000)).toBe(0);
    expect(nearest([], 10)).toBe(-1);
    expect(clamp(10, 0, 5)).toBe(5);
    expect(clamp(-1, 0, 5)).toBe(0);
  });
});

describe("a passing pointer", () => {
  it("pushes a hanger's foot the way it goes, no harder than 40 and no softer than 12", () => {
    // A positive angle takes the foot to the left.
    expect(nudge(500)).toBe(-20);
    expect(nudge(-500)).toBe(20);
    expect(nudge(10)).toBe(-12);
    expect(nudge(-9000)).toBe(40);
  });
});
