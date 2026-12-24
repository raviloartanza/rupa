import { describe, expect, it } from "vitest";
import { toHold, type Candidate } from "./hold";

const one = (id: number, over: Partial<Candidate> = {}): Candidate => ({ id, playing: false, inView: false, distance: Infinity, used: 0, ...over });
const kept = (candidates: Candidate[], limit: number) => [...toHold(candidates, limit)].sort((a, b) => a - b);

describe("the previews that keep their video", () => {
  it("are the nearest, as many as the limit, however many there are", () => {
    const hundred = Array.from({ length: 100 }, (_, id) => one(id, { distance: 100 - id }));
    expect(kept(hundred, 4)).toEqual([96, 97, 98, 99]);
  });

  it("are first those that play, then those in view, then the near", () => {
    expect(kept([one(1, { distance: 1 }), one(2, { distance: 9, playing: true }), one(3, { distance: 5, inView: true }), one(4, { distance: 2 })], 3)).toEqual([1, 2, 3]);
  });

  // A slab in view never changes from its video to its still (docs/ARCHITECTURE.md).
  it("hold all that play or are in view, though they pass the limit", () => {
    expect(kept([one(1, { inView: true }), one(2, { inView: true }), one(3, { inView: true }), one(4, { playing: true }), one(5, { distance: 0.5 })], 2)).toEqual([1, 2, 3, 4]);
  });

  it("among those with no place are the ones seen last", () => {
    expect(kept([one(1, { used: 10 }), one(2, { used: 30 }), one(3, { used: 20 })], 2)).toEqual([2, 3]);
  });
});
