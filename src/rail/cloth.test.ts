import { describe, expect, it } from "vitest";
import { bendFor, stretchKeyword } from "./cloth";

describe("the bend of the cloth", () => {
  it("trails the way the panel came from, the more the faster", () => {
    expect(bendFor(0, 300)).toBeCloseTo(0);
    // Panels moving left: the hem is left behind on the right.
    expect(bendFor(800, 300)).toBeGreaterThan(0);
    expect(bendFor(-800, 300)).toBe(-bendFor(800, 300));
    expect(bendFor(1600, 300)).toBeGreaterThan(bendFor(800, 300));
  });

  it("never passes 18 percent of the width", () => {
    expect(bendFor(100_000, 300)).toBeCloseTo(54);
    expect(bendFor(-100_000, 200)).toBeCloseTo(-36);
  });
});

describe("the width of a letter on the cloth", () => {
  it("is the named width nearest the one the page asks for, as a canvas takes names only", () => {
    expect(stretchKeyword(100)).toEqual(["normal", 100]);
    expect(stretchKeyword(150)).toEqual(["extra-expanded", 150]);
    expect(stretchKeyword(108.3)).toEqual(["semi-expanded", 112.5]);
    expect(stretchKeyword(58)).toEqual(["extra-condensed", 62.5]);
    expect(stretchKeyword(93)).toEqual(["semi-condensed", 87.5]);
    expect(stretchKeyword(30)).toEqual(["ultra-condensed", 50]);
  });
});
