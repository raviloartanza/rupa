import { describe, expect, it } from "vitest";
import { REST, shares, wayAt } from "./loop.mts";

describe("the way a value of a loop has gone", () => {
  const length = 8;
  const moving = length - REST;

  it("starts at none, is all the way halfway through, and is back by the end", () => {
    expect(wayAt(0, length)).toBe(0);
    expect(wayAt(moving / 2, length)).toBeCloseTo(1);
    expect(wayAt(length, length)).toBeCloseTo(0);
  });

  it("sets out and comes back slowly", () => {
    const step = 1 / 60;
    expect(wayAt(step, length)).toBeLessThan(0.001);
    expect(wayAt(moving - step, length)).toBeLessThan(0.001);
  });

  // What eases after a value needs a moment to come to rest before the first frame follows.
  it("rests at the start's value for the last second", () => {
    for (const seconds of [moving, moving + 0.5, length]) expect(wayAt(seconds, length)).toBeCloseTo(0);
  });
});

describe("the shares of a recording", () => {
  it("are runs one after another, all of the frames between them", () => {
    expect(shares(10, 3)).toEqual([
      [0, 4],
      [4, 7],
      [7, 10],
    ]);
    expect(shares(2, 3)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });
});
