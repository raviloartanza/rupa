import { describe, expect, it } from "vitest";
import { bendFor, linesOf, stretchKeyword } from "./cloth";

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

describe("the lines of the words on the cloth", () => {
  // Ten units a character.
  const measure = (text: string) => text.length * 10;

  it("keeps on one line what the page has on one, though the canvas draws it wider", () => {
    expect(linesOf(["Retro", "OS"], 75, 1, measure)).toEqual(["Retro OS"]);
    expect(linesOf(["On", "the", "cutting", "table"], 150, 1, measure)).toEqual(["On the cutting table"]);
  });

  it("breaks into as many lines as the page did", () => {
    expect(linesOf(["Art", "Deco"], 50, 2, measure)).toEqual(["Art", "Deco"]);
    expect(linesOf(["Neo", "Brutal", "Press"], 95, 2, measure)).toEqual(["Neo Brutal", "Press"]);
  });

  it("ends for a box with no room at all", () => {
    expect(linesOf(["Retro", "OS"], -4, 1, measure)).toEqual(["Retro OS"]);
  });
});
