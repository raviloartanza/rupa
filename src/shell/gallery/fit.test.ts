import { describe, expect, it } from "vitest";
import { advance, fit, letOut, type Advance } from "./fit";

const letter: Advance = [30, 60, 90];
const line = Array.from({ length: 10 }, () => letter);
const length = (widths: number[]) => widths.reduce((sum, width, i) => sum + advance(line[i], width), 0);

describe("a letter's width", () => {
  it("lies between the widths measured at 50, 100, and 150", () => {
    expect([50, 75, 100, 125, 150].map((width) => advance(letter, width))).toEqual([30, 45, 60, 75, 90]);
    expect(advance([20, 60, 70], 75)).toBe(40);
    expect(advance([20, 60, 70], 125)).toBe(65);
  });

  it("is let out near the pointer and not at all from 220 px", () => {
    expect(letOut(0)).toBe(1);
    expect(letOut(100)).toBeGreaterThan(letOut(160));
    expect(letOut(220)).toBe(0);
    expect(letOut(900)).toBe(0);
  });
});

describe("a line that keeps its length", () => {
  it("lets one letter out and takes the others in", () => {
    const wanted = line.map((_, i) => (i === 3 ? 150 : 100));
    const widths = fit(line, wanted, 600);
    expect(length(widths)).toBeCloseTo(600, 0);
    expect(widths[3]).toBeGreaterThan(100);
    expect(widths[0]).toBeLessThan(100);
  });

  it("leaves a line at rest as it is", () => {
    for (const width of fit(line, line.map(() => 93), length(line.map(() => 93)))) expect(width).toBeCloseTo(93, 1);
  });

  it("keeps every width between 50 and 150, whatever it is asked", () => {
    const widths = fit(line, line.map((_, i) => (i % 2 ? 900 : -900)), 600);
    for (const width of widths) {
      expect(width).toBeGreaterThanOrEqual(50);
      expect(width).toBeLessThanOrEqual(150);
    }
    expect(length(widths)).toBeCloseTo(600, 0);
    expect(fit(line, line.map(() => 100), 10_000).every((width) => width === 150)).toBe(true);
  });
});
