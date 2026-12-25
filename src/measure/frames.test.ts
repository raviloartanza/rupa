import { describe, expect, it } from "vitest";
import { glideAt, lateness, ratesBySecond } from "./frames";

describe("the frames that came late", () => {
  const unmarked = (gaps: number[]) => gaps.map(() => false);

  it("finds none where each came within a screen frame and a half", () => {
    const gaps = [17, 16, 18, 25, 17];
    expect(lateness(gaps, 17, unmarked(gaps))).toEqual({ late: 0, missed: 0, longest: 25, apart: undefined, bunched: 0, marked: 0, share: 0 });
  });

  it("counts the late ones, the screen frames missed, how far apart they came, and those in bunches", () => {
    // Late at 1, 2 and 9: the first two come together, the last alone.
    const gaps = [17, 34, 34, 17, 17, 17, 17, 17, 17, 51];
    const found = lateness(gaps, 17, unmarked(gaps));
    expect(found).toMatchObject({ late: 3, missed: 4, longest: 51, bunched: 2 });
    expect(found.apart).toEqual({ median: 4, min: 1, max: 7 });
  });

  it("says how many followed a frame with a new video picture, beside how many frames had one", () => {
    const gaps = [17, 34, 17, 34];
    expect(lateness(gaps, 17, [false, true, true, false])).toMatchObject({ late: 2, marked: 1, share: 0.5 });
  });

  it("has nothing to tell of no frames", () => {
    expect(lateness([], 17, [])).toMatchObject({ late: 0, missed: 0, longest: 0, share: 0 });
  });
});

describe("the way a gliding row takes the room", () => {
  const start = { column: 3, row: -2 };

  it("goes out by a panel and half a row and comes back, the same every time round", () => {
    expect(glideAt(start, 0, 2)).toEqual(start);
    expect(glideAt(start, 1, 2)).toEqual({ column: 4, row: -1.5 });
    expect(glideAt(start, 2, 2).column).toBeCloseTo(3, 9);
    expect(glideAt(start, 2.5, 2).column).toBeCloseTo(glideAt(start, 0.5, 2).column, 9);
  });
});

describe("the frames a second of a watch, second by second", () => {
  const every = (ms: number, upTo: number) => Array.from({ length: Math.floor(upTo / ms) + 1 }, (_, i) => i * ms);

  it("counts whole seconds only: what is left over of the last is not one", () => {
    // Six seconds and a frame or two more, as a watch ends.
    expect(ratesBySecond(every(20, 6040))).toEqual([50, 50, 50, 50, 50, 50]);
  });

  it("shows a second in which no frame began as none", () => {
    expect(ratesBySecond([0, 500, 2500, 3000])).toEqual([1, 0, 2]);
  });

  it("gives the one figure a watch shorter than a second has", () => {
    expect(ratesBySecond(every(20, 400))).toEqual([50]);
  });
});
