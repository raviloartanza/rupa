import { describe, expect, it } from "vitest";
import { lengthTo, sewnAt, threadPath } from "./thread";

/** Samples of a thread that runs down 100, across 50, and down 100 again. */
const samples = [
  { at: 0, y: 0 },
  { at: 100, y: 100 },
  { at: 150, y: 100 },
  { at: 250, y: 200 },
];

describe("how far the thread has come", () => {
  it("has sewn as far as the thread reaches down to a height, all of a stretch across included", () => {
    expect(lengthTo(samples, 0)).toBe(0);
    expect(lengthTo(samples, 50)).toBeCloseTo(50);
    expect(lengthTo(samples, 100)).toBe(150);
    expect(lengthTo(samples, 175)).toBeCloseTo(225);
  });

  it("is nothing above where it starts and all of it below where it ends", () => {
    expect(lengthTo(samples, -30)).toBe(0);
    expect(lengthTo(samples, 900)).toBe(250);
  });
});

describe("where the thread runs", () => {
  const stops = [
    { x: 300, y: 200 },
    { x: 700, y: 500 },
  ];

  it("starts at the top, passes through each stop in turn, and ends at the foot", () => {
    const d = threadPath({ x: 500, y: 0 }, stops, { x: 500, y: 800 });
    expect(d.startsWith("M500 0")).toBe(true);
    expect(d.indexOf("300 200")).toBeGreaterThan(0);
    expect(d.indexOf("700 500")).toBeGreaterThan(d.indexOf("300 200"));
    expect(d.endsWith("500 800")).toBe(true);
  });

  it("sews a step's drawing as the thread goes down through it", () => {
    expect(sewnAt(180, { top: 200, height: 100 })).toBe(0);
    expect(sewnAt(250, { top: 200, height: 100 })).toBeCloseTo(0.5);
    expect(sewnAt(900, { top: 200, height: 100 })).toBe(1);
  });
});
