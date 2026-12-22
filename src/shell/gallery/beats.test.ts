import { describe, expect, it } from "vitest";
import { CARRY, DURATION } from "../../motion/names";
import { fallsAt } from "./beats";

describe("the rows below the carried one", () => {
  // Rows below the carried one, and panels to a row: the laptop's wall, the tablet's, the phone's.
  it.each([
    [1, 5],
    [2, 5],
    [4, 3],
    [7, 2],
  ])("%i rows of %i each start after the one above, and have all landed within the scene", (deepest, columns) => {
    const starts = Array.from({ length: deepest + 1 }, (_, below) => fallsAt(below, 0, deepest, columns));
    for (let i = 1; i < starts.length; i++) expect(starts[i]).toBeGreaterThan(starts[i - 1] + 0.02);
    expect(fallsAt(deepest, columns - 1, deepest, columns) + CARRY.hang).toBeLessThanOrEqual(DURATION.scene + 1e-9);
  });

  it("takes its time when there are few of them", () => {
    expect(fallsAt(1, 0, 1, 5) - fallsAt(0, 0, 1, 5)).toBeCloseTo(CARRY.rowUp);
  });
});
