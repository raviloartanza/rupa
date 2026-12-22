import { describe, expect, it } from "vitest";
import { resting, step, SWING, type Spring } from "./spring";

/** The values of a spring on its way, frame by frame. */
function run(spring: Spring, target: number, seconds: number, frame = 1 / 60) {
  const path: number[] = [];
  for (let time = 0; time < seconds; time += frame) {
    step(spring, target, frame, SWING);
    path.push(spring.value);
  }
  return path;
}

describe("the swing", () => {
  it("is the damped spring of DESIGN.md", () => {
    expect(SWING).toEqual({ stiffness: 90, damping: 9, mass: 1, most: 14 });
  });

  it("swings past its target and comes to rest on it", () => {
    const spring = { value: 10, velocity: 0 };
    const path = run(spring, 0, 3);
    expect(Math.min(...path)).toBeLessThan(-1);
    expect(resting(spring, 0)).toBe(true);
  });

  it("is not resting while it is on its way", () => {
    expect(resting({ value: 0, velocity: 40 }, 0)).toBe(false);
    expect(resting({ value: 5, velocity: 0 }, 0)).toBe(false);
  });

  it("never passes 14 degrees, however hard it is pushed", () => {
    const path = run({ value: 0, velocity: 5000 }, 0, 2);
    expect(Math.max(...path.map(Math.abs))).toBeLessThanOrEqual(14);
    expect(Math.max(...run({ value: 0, velocity: 0 }, 90, 2))).toBeLessThanOrEqual(14);
  });

  it("stays steady when a frame comes late", () => {
    const spring = { value: 12, velocity: 0 };
    run(spring, 0, 4, 0.25);
    expect(Math.abs(spring.value)).toBeLessThan(0.2);
  });
});
