import { describe, expect, it } from "vitest";
import { governor } from "./governor";

/** What the governor says after frames of one length for so long. */
function run(judge: ReturnType<typeof governor>, frame: number, seconds: number) {
  let step = 0;
  for (let time = 0; time < seconds * 1000; time += frame) step = judge.frame(frame);
  return step;
}

describe("the frame-rate governor", () => {
  it("leaves a device that holds 45 frames a second as it is", () => {
    expect(run(governor(), 1000 / 60, 5)).toBe(0);
    expect(run(governor(), 1000 / 46, 5)).toBe(0);
  });

  it("steps down after a second of slow frames, then gives way", () => {
    const judge = governor();
    expect(run(judge, 1000 / 30, 0.8)).toBe(0);
    expect(run(judge, 1000 / 30, 0.4)).toBe(1);
    expect(run(judge, 1000 / 30, 2)).toBe(2);
  });

  it("stays a step down when that was enough", () => {
    const judge = governor();
    run(judge, 1000 / 30, 1.2);
    expect(run(judge, 1000 / 60, 3)).toBe(1);
  });

  it("is not fooled by a pause, as when the tab was hidden", () => {
    const judge = governor();
    run(judge, 1000 / 60, 0.5);
    judge.frame(4000);
    expect(run(judge, 1000 / 60, 2)).toBe(0);
  });

  it("judges by what it saw in the first second, not by a later stumble", () => {
    const judge = governor();
    run(judge, 1000 / 60, 1.5);
    expect(run(judge, 1000 / 20, 5)).toBe(0);
  });
});
