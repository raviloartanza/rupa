import { describe, expect, it, vi } from "vitest";
import { createVideoJudge } from "./video-judge";

/** Seconds of counts, twice a second: what the playing previews decoded and dropped. */
function watch(judge: ReturnType<typeof createVideoJudge>, seconds: number, playing: number, decoded: number, dropped: number) {
  for (let i = 0; i < seconds * 2; i++) judge.count(500, playing, decoded, dropped);
}

describe("the judge of the previews", () => {
  it("leaves every preview playing while their frames arrive", () => {
    const onStep = vi.fn();
    const judge = createVideoJudge(onStep);
    watch(judge, 30, 6, 180, 9);
    expect(judge.most).toBe(Infinity);
    expect(onStep).not.toHaveBeenCalled();
  });

  it("plays one fewer once more than a tenth of their frames are dropped", () => {
    const onStep = vi.fn();
    const judge = createVideoJudge(onStep);
    watch(judge, 4, 6, 180, 30);
    expect(judge.most).toBe(5);
    expect(onStep).toHaveBeenCalledTimes(1);
  });

  it("takes one at a time, and lets the rest settle before it judges them", () => {
    const judge = createVideoJudge(() => {});
    watch(judge, 4, 6, 180, 90);
    expect(judge.most).toBe(5);
    watch(judge, 2, 5, 150, 90);
    expect(judge.most).toBe(5);
    watch(judge, 3, 5, 150, 90);
    expect(judge.most).toBe(4);
  });

  it("never takes the last one, which is the panel in front", () => {
    const onStep = vi.fn();
    const judge = createVideoJudge(onStep);
    watch(judge, 4, 2, 60, 60);
    expect(judge.most).toBe(1);
    watch(judge, 60, 1, 30, 30);
    expect(judge.most).toBe(1);
    expect(onStep).toHaveBeenCalledTimes(1);
  });

  it("gives previews that have just started time to get going", () => {
    const judge = createVideoJudge(() => {});
    watch(judge, 2, 6, 100, 100);
    watch(judge, 2, 6, 180, 0);
    expect(judge.most).toBe(Infinity);
  });

  it("judges nothing while nothing is decoded", () => {
    const judge = createVideoJudge(() => {});
    watch(judge, 30, 6, 0, 0);
    expect(judge.most).toBe(Infinity);
  });

  it("forgets what it counted when the previews rest", () => {
    const judge = createVideoJudge(() => {});
    watch(judge, 2, 6, 180, 0);
    watch(judge, 1.5, 6, 180, 90);
    judge.rest();
    watch(judge, 1.5, 6, 180, 0);
    expect(judge.most).toBe(Infinity);
  });
});
