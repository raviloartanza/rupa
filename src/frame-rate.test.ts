import { describe, expect, it } from "vitest";
import { createJudge } from "./frame-rate";

type Judge = ReturnType<typeof createJudge>;

/** Feeds frames of one length for a time, in milliseconds. */
const run = (judge: Judge, frame: number, time: number) => {
  for (let at = 0; at < time; at += frame) judge.frame(frame);
};

function watch(options: Partial<Parameters<typeof createJudge>[0]> = {}) {
  const taken: number[] = [];
  let gaveUp = 0;
  const judge = createJudge({ steps: 3, onStep: (step) => taken.push(step), onGiveUp: () => gaveUp++, ...options });
  return { judge, taken, gaveUp: () => gaveUp };
}

describe("the judge of frame rate", () => {
  it("leaves a device alone that holds 45 frames a second", () => {
    const { judge, taken, gaveUp } = watch();
    run(judge, 1000 / 60, 30_000);
    run(judge, 1000 / 46, 5_000);
    expect(taken).toEqual([]);
    expect(gaveUp()).toBe(0);
  });

  it("steps down once a second under 45 frames, in order, and no further than there are steps", () => {
    const { judge, taken } = watch();
    run(judge, 30, 1_020);
    expect(taken).toEqual([1]);
    run(judge, 30, 1_020);
    expect(taken).toEqual([1, 2]);
    run(judge, 30, 5_000);
    expect(taken).toEqual([1, 2, 3]);
  });

  it("tells each second's rate, whether or not it takes a step", () => {
    const rates: number[] = [];
    const { judge } = watch({ onRate: (rate) => rates.push(Math.round(rate)) });
    run(judge, 20, 1_000);
    run(judge, 40, 1_000);
    expect(rates).toEqual([50, 25]);
  });

  it("gives up once, under the lowest step", () => {
    const { judge, gaveUp } = watch();
    run(judge, 1000 / 30, 30_000);
    expect(gaveUp()).toBe(1);
  });

  it("goes on judging after a good second, so that a later slow spell is caught", () => {
    const { judge, taken } = watch();
    run(judge, 16, 3_000);
    run(judge, 40, 2_100);
    expect(taken.length).toBeGreaterThan(0);
  });

  it("stays at the step that holds", () => {
    const { judge, taken, gaveUp } = watch();
    run(judge, 1000 / 30, 1_100);
    run(judge, 1000 / 60, 20_000);
    expect(taken).toEqual([1]);
    expect(gaveUp()).toBe(0);
  });

  it("does not count a gap, when the page was away or nothing moved", () => {
    const { judge, taken } = watch({ gap: 250 });
    for (let i = 0; i < 10; i++) {
      run(judge, 16, 500);
      judge.frame(5_000);
    }
    expect(taken).toEqual([]);
  });

  it("counts frames of more than a second where the gap says so", () => {
    const { judge, taken, gaveUp } = watch({ gap: 5_000 });
    run(judge, 1_400, 60_000);
    expect(taken).toEqual([1, 2, 3]);
    expect(gaveUp()).toBe(1);
  });

  it("forgets the part of a second it had counted when it is rested", () => {
    const { judge, taken } = watch();
    for (let i = 0; i < 10; i++) {
      run(judge, 40, 600);
      judge.rest();
    }
    expect(taken).toEqual([]);
  });

  it("does not judge the first moments, nor the moments after a step", () => {
    const { judge, taken } = watch({ grace: 1_500, gap: 5_000 });
    run(judge, 100, 1_400);
    expect(taken).toEqual([]);
    run(judge, 100, 1_200);
    expect(taken).toEqual([1]);
    run(judge, 100, 2_300);
    expect(taken).toEqual([1]);
    run(judge, 100, 400);
    expect(taken).toEqual([1, 2]);
  });

  it("does not take a screen that only shows 30 frames a second for a slow device", () => {
    const { judge, taken } = watch({ refresh: 30 });
    run(judge, 1000 / 30, 20_000);
    expect(taken).toEqual([]);
  });

  it("does nothing where there is no step to take", () => {
    const { judge } = watch({ steps: 0, onGiveUp: undefined });
    expect(() => run(judge, 100, 5_000)).not.toThrow();
  });
});
