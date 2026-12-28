import { describe, expect, it } from "vitest";
import { timesOf, type Move } from "./how";

const moves: Move[] = [
  { part: "a", step: 0, from: { opacity: 0 }, to: { opacity: 1 } },
  { part: "b", step: 1, from: { opacity: 0 }, to: { opacity: 1 } },
  { part: "c", step: 2, after: 0.9, length: "small", from: { opacity: 0 }, to: { opacity: 1 } },
];

describe("the drawings of How it works", () => {
  const { cycle, parts } = timesOf(moves);

  it("play one after another, each step after the one before has ended", () => {
    expect(parts[0].start).toBe(0);
    expect(parts[1].start).toBeGreaterThan(parts[0].end);
    expect(parts[2].start).toBeGreaterThan(parts[1].end);
  });

  it("go back together, softly, once the last has ended, and begin again", () => {
    for (const part of parts) {
      expect(part.back).toBeGreaterThan(parts[2].end);
      expect(part.back).toBe(parts[0].back);
      expect(part.frames.at(0)).toMatchObject({ offset: 0, opacity: 0 });
      expect(part.frames.at(-1)).toMatchObject({ offset: 1, opacity: 0 });
      // Each offset after the one before, within the one round.
      const offsets = part.frames.map((frame) => frame.offset as number);
      expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    }
    expect(cycle).toBeGreaterThan(parts[0].back);
  });
});
