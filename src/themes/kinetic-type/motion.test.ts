// The look's movement, as numbers: the line that stays full, the letters two words share, the way
// a letter takes, and DESIGN.md's "Soft, not hurried" for the curves.
import { describe, expect, it } from "vitest";
import { breath, clearedAt, ease, fill, matching, passed, shows, speed, travel } from "./motion.js";
import { theme } from "./theme";

/** How far a way has come at each thousandth of its time. */
const sampled = (at: (u: number) => number) => Array.from({ length: 1001 }, (_, step) => at(step / 1000));

/** The same for a CSS curve. */
function curve(value: string) {
  const [x1, y1, x2, y2] = value.match(/-?[\d.]+/g)!.map(Number);
  const at = (one: number, two: number, t: number) => 3 * one * t * (1 - t) ** 2 + 3 * two * t ** 2 * (1 - t) + t ** 3;
  return sampled((u) => {
    let low = 0, high = 1;
    for (let i = 0; i < 40; i++) {
      const middle = (low + high) / 2;
      if (at(x1, x2, middle) < u) low = middle;
      else high = middle;
    }
    return at(y1, y2, low);
  });
}

const fastest = (way: number[]) => Math.max(...way.slice(1).map((place, step) => (place - way[step]) * 1000));

describe("Kinetic Type's line", () => {
  it.each([
    [[1, 1, 1], [10, 10], 300],
    [[9, 0.4, 2, 5, 1], [8, 8, 8, 8], 1376],
    [[3], [], 40],
  ])("is full from one end to the other, whatever the letters take: %j", (shares, gaps, length) => {
    const places = fill(shares, gaps, length);
    expect(places[0][0]).toBe(0);
    const [from, wide] = places.at(-1)!;
    expect(from + wide).toBeCloseTo(length, 6);
  });

  it("gives one letter room by taking it from the others, in their proportion", () => {
    const [before, after] = [fill([1, 1, 2], [0, 0], 400), fill([4, 1, 2], [0, 0], 400)];
    expect(after[0][1]).toBeGreaterThan(before[0][1]);
    expect(after[2][1] / after[1][1]).toBeCloseTo(before[2][1] / before[1][1], 6);
  });
});

describe("Kinetic Type's wave", () => {
  // At rest, not only under the pointer: a light letter beside a heavy one in every frame.
  it.each([3, 4, 5, 6, 7, 8, 9])("has a light letter and a heavy one at every moment among %i", (count) => {
    for (let turn = 0; turn < 2; turn += 0.01) {
      const weights = Array.from({ length: count }, (_, index) => breath(turn, index, count).weight);
      expect(Math.min(...weights)).toBeLessThan(0.2);
      expect(Math.max(...weights)).toBeGreaterThan(0.9);
    }
  });

  it("breathes in width too, and comes round in two waves", () => {
    const widths = Array.from({ length: 200 }, (_, step) => breath(step / 100, 1, 6).share);
    expect(Math.max(...widths) / Math.min(...widths)).toBeGreaterThan(2.5);
    expect(breath(2.3, 4, 6)).toEqual({ share: expect.closeTo(breath(0.3, 4, 6).share, 6), weight: expect.closeTo(breath(0.3, 4, 6).weight, 6) });
  });
});

describe("Kinetic Type's way to another word", () => {
  it("takes across only letters that keep their order, so that no two pass each other", () => {
    for (const [from, to] of [["LETTER", "PRESS"], ["PRESS", "POSTER"], ["POSTER", "LETTER"], ["ARCHIVE", "REVIEWS"]]) {
      const found = matching(from, to);
      const kept = found.filter((old) => old >= 0);
      expect(kept).toEqual([...kept].sort((a, b) => a - b));
      found.forEach((old, i) => old >= 0 && expect(from[old]).toBe(to[i]));
    }
    expect(matching("LETTER", "PRESS")).toEqual([-1, -1, 1, -1, -1]);
    expect(matching("PRESS", "POSTER").filter((old) => old >= 0)).toHaveLength(2);
    expect(matching("", "AB")).toEqual([-1, -1]);
  });

  it("lets a line set itself once the last letter has left its place", () => {
    const line = { x: 100, y: 100, w: 100, h: 50 };
    const across = [0, 0.25, 0.5, 0.75, 1].map((u) => ({ u, boxes: [{ x: u * 400, y: 110, w: 20, h: 20 }] }));
    // It lies on the line at a quarter of the way, and no more from half on.
    expect(clearedAt(across, line)).toBe(0.5);
    expect(clearedAt(across, { x: 100, y: 400, w: 10, h: 10 })).toBe(0);
  });

  it("draws a letter only where it can be seen under a front that runs down the columns", () => {
    const size = { width: 1200, height: 800 };
    const letter = { x: 210, y: 300, w: 180, h: 200 }; // columns 2 and 3 of 12
    const none = Array(12).fill(0), all = Array(12).fill(1), half = Array(12).fill(0.5);
    expect(shows(letter, all, none, size)).toBe(true);
    expect(shows(letter, none, none, size)).toBe(false); // the front has not come yet
    expect(shows(letter, all, all, size)).toBe(false); // what lies over it covers it whole
    expect(shows(letter, half, none, size)).toBe(true);
    expect(shows(letter, all, half, size)).toBe(true);
    expect(shows(letter, all, [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0], size)).toBe(false);
  });

  it("sets a letter out as fast as it was going, and brings it to rest", () => {
    expect(travel(10, 50, 0, 0)).toBe(10);
    expect(travel(10, 50, 0, 1)).toBe(50);
    expect(speed(10, 50, 70, 0)).toBeCloseTo(70, 6);
    expect(speed(10, 50, 70, 1)).toBeCloseTo(0, 6);
  });

  it("goes on from where it is when it is turned back half way", () => {
    const here = travel(0, 100, 0, 0.5), going = speed(0, 100, 0, 0.5);
    expect(travel(here, 0, going, 0)).toBeCloseTo(here, 6);
    expect(speed(here, 0, going, 0)).toBeCloseTo(going, 6);
    expect(travel(here, 0, going, 0.05)).toBeGreaterThan(here);
  });

  // What makes a movement look rushed is its top speed, not its length.
  it.each([
    ["a letter's way", sampled((u) => travel(0, 1, 0, u))],
    ["a column's", sampled(ease)],
  ])("covers no more than about a third of it early, at no more than about three times its average speed: %s", (_name, way) => {
    expect(way[200]).toBeLessThan(0.36);
    expect(fastest(way)).toBeLessThan(3.1);
  });

  it.each(["ease-out", "ease-spring"])("and so do its CSS curves: %s", (name) => {
    const way = curve(theme.tokens[name as keyof typeof theme.tokens]);
    expect(way[200]).toBeLessThan(0.36);
    expect(fastest(way)).toBeLessThan(3.1);
  });
});

describe("Kinetic Type's screens further down", () => {
  it("draws nothing of a screen whose top is at the window's foot, and all once its foot is there", () => {
    expect(passed(900, 600, 900)).toBe(0);
    expect(passed(300, 600, 900)).toBe(1);
    expect(passed(600, 600, 900)).toBeCloseTo(0.5, 6);
  });

  it("stays at its ends beyond them, and finishes a screen taller than the window as it leaves", () => {
    expect(passed(1200, 600, 900)).toBe(0);
    expect(passed(-4000, 600, 900)).toBe(1);
    expect(passed(0, 1800, 900)).toBeCloseTo(0.5, 6);
    expect(passed(-900, 1800, 900)).toBe(1);
  });
});
