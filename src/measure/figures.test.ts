import { describe, expect, it } from "vitest";
import { longest, rateOf, spoiled, spread, type Surroundings } from "./figures";

describe("the figures of a run of frames", () => {
  it("gives the middle time, and the time one in twenty took longer than", () => {
    const times = Array.from({ length: 100 }, (_, i) => 100 - i); // 1 to 100, out of order
    expect(spread(times)).toEqual({ median: 50.5, worst: 95 });
    expect(spread([30, 10, 20])).toEqual({ median: 20, worst: 30 });
    expect(times[0]).toBe(100); // what was counted is not reordered
  });

  it("has no figures where nothing was counted", () => {
    expect(spread([])).toBeUndefined();
    expect(rateOf([])).toBe(0);
  });

  it("counts frames a second over the whole of the time, not the mean of the rates", () => {
    expect(rateOf([10, 10, 10, 70])).toBe(40);
  });

  it("names the longest frames, the longest first", () => {
    const frames = [
      { at: 0, ms: 16 },
      { at: 100, ms: 400 },
      { at: 900, ms: 17 },
      { at: 2000, ms: 90 },
    ];
    expect(longest(frames, 2)).toEqual([
      { at: 100, ms: 400 },
      { at: 2000, ms: 90 },
    ]);
  });
});

describe("a run that would give wrong figures", () => {
  const start: Surroundings = { hidden: false, width: 1440, height: 900, ratio: 1.25, scrolled: 0 };

  it("is not spoiled while nothing changes", () => {
    expect(spoiled(start, { ...start })).toBeUndefined();
  });

  it("is spoiled by a hidden tab, a resized window, another screen, or a scroll, and says which", () => {
    expect(spoiled(start, { ...start, hidden: true })).toMatch(/hidden/);
    expect(spoiled(start, { ...start, width: 1400 })).toMatch(/size/);
    expect(spoiled(start, { ...start, height: 700 })).toMatch(/size/);
    expect(spoiled(start, { ...start, ratio: 2 })).toMatch(/zoom|screen/);
    expect(spoiled(start, { ...start, scrolled: 300 })).toMatch(/scroll/);
  });

  it("is spoiled from the start in a tab that is not in front", () => {
    expect(spoiled({ ...start, hidden: true }, { ...start, hidden: true })).toMatch(/hidden/);
  });
});
