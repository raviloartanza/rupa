import { describe, expect, it } from "vitest";
import { governor } from "./governor";

/** Feeds frames of one length for a time, in milliseconds. */
const run = (judge: ReturnType<typeof governor>, frame: number, time: number) => {
  for (let at = 0; at < time; at += frame) judge.frame(frame);
};
const steps = () => {
  const taken: number[] = [];
  return { taken, list: [1, 2, 3].map((step) => () => void taken.push(step)) };
};

describe("the governor of frame rate", () => {
  it("leaves a device alone that holds 45 frames a second", () => {
    const { taken, list } = steps();
    const judge = governor(list);
    run(judge, 1000 / 60, 10_000);
    run(judge, 1000 / 46, 5_000);
    expect(taken).toEqual([]);
  });

  it("steps down once a second under 45 frames, in the theme's order, and no further than it has steps", () => {
    const { taken, list } = steps();
    const judge = governor(list);
    run(judge, 30, 1_020);
    expect(taken).toEqual([1]);
    run(judge, 30, 1_020);
    expect(taken).toEqual([1, 2]);
    run(judge, 30, 5_000);
    expect(taken).toEqual([1, 2, 3]);
  });

  it("goes on judging after a good second, so that a later slow spell is caught", () => {
    const { taken, list } = steps();
    const judge = governor(list);
    run(judge, 16, 3_000);
    run(judge, 40, 2_100);
    expect(taken.length).toBeGreaterThan(0);
  });

  it("does not count a gap, when the page was away or nothing moved", () => {
    const { taken, list } = steps();
    const judge = governor(list);
    for (let i = 0; i < 10; i++) {
      run(judge, 16, 500);
      judge.frame(5_000);
    }
    expect(taken).toEqual([]);
  });

  it("forgets the part of a second it had counted when it is rested", () => {
    const { taken, list } = steps();
    const judge = governor(list);
    for (let i = 0; i < 10; i++) {
      run(judge, 40, 600);
      judge.rest();
    }
    expect(taken).toEqual([]);
  });

  it("does nothing where a theme names no step", () => {
    const judge = governor([]);
    expect(() => run(judge, 100, 5_000)).not.toThrow();
  });
});
