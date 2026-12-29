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

  // One slow second is a hitch: a tab elsewhere, a texture on its way.
  it("takes no step for one slow second alone", () => {
    const { judge, taken } = watch();
    for (let i = 0; i < 5; i++) {
      run(judge, 30, 1_020);
      run(judge, 16, 1_020);
    }
    expect(taken).toEqual([]);
  });

  it("steps down after two seconds in a row under 45 frames, in order, and no further than there are steps", () => {
    const { judge, taken } = watch();
    run(judge, 30, 2_040);
    expect(taken).toEqual([1]);
    run(judge, 30, 2_040);
    expect(taken).toEqual([1, 2]);
    run(judge, 30, 10_000);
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

  it("tries the next better step after ten seconds at the screen's own rate", () => {
    const { judge, taken, gaveUp } = watch();
    run(judge, 1000 / 30, 2_100);
    run(judge, 1000 / 60, 9_000);
    expect(taken).toEqual([1]);
    run(judge, 1000 / 60, 2_500);
    expect(taken).toEqual([1, 0]);
    expect(gaveUp()).toBe(0);
  });

  it("goes back up one step at a time", () => {
    const { judge, taken } = watch();
    run(judge, 30, 4_100);
    run(judge, 1000 / 60, 30_000);
    expect(taken).toEqual([1, 2, 1, 0]);
  });

  it("stays where it is while it holds 45 but not the screen's own rate", () => {
    const { judge, taken } = watch();
    run(judge, 30, 2_100);
    run(judge, 1000 / 50, 60_000);
    expect(taken).toEqual([1]);
  });

  it("counts the steady seconds anew after one that was not", () => {
    const { judge, taken } = watch();
    run(judge, 30, 2_100);
    for (let i = 0; i < 4; i++) {
      run(judge, 1000 / 60, 7_000);
      run(judge, 1000 / 50, 1_100);
    }
    expect(taken).toEqual([1]);
  });

  // So that the picture does not go back and forth for as long as the page is open (NFR-03).
  it("leaves a step taken for good once the one above it has failed twice", () => {
    const { judge, taken } = watch();
    // A device that is slow with all of it, and fast with one step taken.
    for (let at = 0; at < 90_000; ) {
      const frame = taken.at(-1) ? 1000 / 60 : 30;
      judge.frame(frame);
      at += frame;
    }
    expect(taken).toEqual([1, 0, 1]);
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

  // A device under four frames a second: every frame it draws is longer than the gap.
  it("counts long frames that come one after another, or the slowest devices are left alone", () => {
    const { judge, taken, gaveUp } = watch();
    run(judge, 400, 30_000);
    expect(taken).toEqual([1, 2, 3]);
    expect(gaveUp()).toBe(1);
  });

  it("holds one long frame alone for a page that was away, however often it comes back", () => {
    const { judge, taken } = watch({ grace: 2_000 });
    for (let i = 0; i < 20; i++) {
      run(judge, 16, 500);
      judge.frame(900);
      run(judge, 16, 500);
      judge.frame(60_000);
    }
    expect(taken).toEqual([]);
  });

  it("does not take the long frame after a rest for the second of a row", () => {
    const { judge, taken } = watch();
    for (let i = 0; i < 20; i++) {
      judge.frame(1_200);
      judge.rest();
    }
    expect(taken).toEqual([]);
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
    run(judge, 100, 3_400);
    expect(taken).toEqual([]);
    run(judge, 100, 200);
    expect(taken).toEqual([1]);
    run(judge, 100, 3_300);
    expect(taken).toEqual([1]);
    run(judge, 100, 400);
    expect(taken).toEqual([1, 2]);
  });

  it("does not judge the first moments after a rest", () => {
    const { judge, taken } = watch({ grace: 1_500, gap: 5_000 });
    run(judge, 16, 3_000);
    judge.rest();
    run(judge, 100, 1_400);
    run(judge, 16, 2_000);
    expect(taken).toEqual([]);
  });

  it("does not take a screen that only shows 30 frames a second for a slow device", () => {
    const { judge, taken } = watch({ refresh: 30 });
    run(judge, 1000 / 30, 20_000);
    expect(taken).toEqual([]);
    run(judge, 50, 2_100);
    run(judge, 1000 / 30, 11_000);
    expect(taken).toEqual([1, 0]);
  });

  it("does nothing where there is no step to take", () => {
    const { judge } = watch({ steps: 0, onGiveUp: undefined });
    expect(() => run(judge, 100, 5_000)).not.toThrow();
  });
});
