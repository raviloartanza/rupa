import { describe, expect, it } from "vitest";
import { createGovernor } from "./governor";

function run(governor: ReturnType<typeof createGovernor>, from: number, seconds: number, interval: number) {
  let now = from;
  while (now < from + seconds * 1000) governor.frame((now += interval));
  return now;
}

function watch(refresh = 60) {
  const steps: number[] = [];
  let gaveUp = 0;
  const governor = createGovernor({ lowest: 3, refresh, onStep: (step) => steps.push(step), onGiveUp: () => gaveUp++ });
  return { governor, steps, gaveUp: () => gaveUp };
}

describe("governor", () => {
  it("leaves a fast device alone", () => {
    const { governor, steps, gaveUp } = watch();
    run(governor, 0, 30, 1000 / 60);
    expect(steps).toEqual([]);
    expect(gaveUp()).toBe(0);
  });

  it("does not judge the first moments, while the room is being built", () => {
    const { governor, steps } = watch();
    run(governor, 0, 1.4, 100);
    expect(steps).toEqual([]);
  });

  it("steps down a step at a time while under 45 frames a second, and gives up once, under the lowest", () => {
    const { governor, steps, gaveUp } = watch();
    run(governor, 0, 30, 1000 / 30);
    expect(steps).toEqual([1, 2, 3]);
    expect(gaveUp()).toBe(1);
  });

  it("stays at the step that holds", () => {
    const { governor, steps, gaveUp } = watch();
    const at = run(governor, 0, 4, 1000 / 30);
    run(governor, at, 20, 1000 / 60);
    expect(steps).toEqual([1]);
    expect(gaveUp()).toBe(0);
  });

  it("judges a device that takes more than a second over a frame", () => {
    const { governor, steps, gaveUp } = watch();
    run(governor, 0, 60, 1400);
    expect(steps).toEqual([1, 2, 3]);
    expect(gaveUp()).toBe(1);
  });

  it("does not count the time the room rested", () => {
    const { governor, steps } = watch();
    let now = run(governor, 0, 3, 1000 / 60);
    for (let i = 0; i < 20; i++) {
      governor.rest();
      now += 5000;
      governor.frame(now);
      governor.frame((now += 1000 / 60));
    }
    expect(steps).toEqual([]);
  });

  it("does not take a screen that only shows 30 frames a second for a slow device", () => {
    const { governor, steps } = watch(30);
    run(governor, 0, 20, 1000 / 30);
    expect(steps).toEqual([]);
  });
});
