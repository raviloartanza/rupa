import { describe, expect, it } from "vitest";
import { drawnApart, lineAt, placeAmong } from "./story-moves";

describe("the string's drops", () => {
  it("are one body while the string is low in the window, and each by itself once it has come up", () => {
    expect(drawnApart(800, 800)).toBe(0);
    expect(drawnApart(400, 800)).toBe(1);
    expect(drawnApart(600, 800)).toBeGreaterThan(0);
    expect(drawnApart(600, 800)).toBeLessThan(1);
  });

  it("go where they are let go, counted by the others already passed", () => {
    expect(placeAmong(10, [100, 200, 300])).toBe(0);
    expect(placeAmong(250, [100, 200, 300])).toBe(2);
    expect(placeAmong(900, [100, 200, 300])).toBe(3);
    expect(placeAmong(50, [])).toBe(0);
  });
});

describe("the words of the song", () => {
  it("come one line after another as the screen is scrolled through, and stay at the ends", () => {
    // A screen three windows long: two windows of scrolling for six lines.
    expect(lineAt(200, 2700, 900, 6)).toBe(0);
    expect(lineAt(0, 2700, 900, 6)).toBe(0);
    expect(lineAt(-901, 2700, 900, 6)).toBe(3);
    expect(lineAt(-1800, 2700, 900, 6)).toBe(5);
    expect(lineAt(-4000, 2700, 900, 6)).toBe(5);
  });

  it("show the first line of a screen no taller than the window", () => {
    expect(lineAt(0, 900, 900, 6)).toBe(0);
  });
});
