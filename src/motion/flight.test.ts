import { describe, expect, it } from "vitest";
import { createLeg, curveOf } from "./flight";

const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const travel = curveOf("0.6, 0, 0.25, 1");

describe("a curve", () => {
  it("runs from nothing to all, never back", () => {
    expect(travel(0)).toBe(0);
    expect(travel(1)).toBe(1);
    let last = 0;
    for (const t of steps) {
      const now = travel(t);
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
  });
  it("is the cubic-bezier of its four numbers", () => {
    // Where the bezier's own parameter is a half: x = 3/8 x1 + 3/8 x2 + 1/8, and y likewise.
    const x = 0.375 * 0.6 + 0.375 * 0.25 + 0.125;
    expect(travel(x)).toBeCloseTo(0.375 * 0 + 0.375 * 1 + 0.125, 4);
  });
});

describe("a leg of the camera's way, from 0 where it was to 1 at the panel", () => {
  it("sets out from rest along its curve, and stays at its end", () => {
    const leg = createLeg({ now: 1000, from: 0, to: 1, duration: 400, curve: (t) => t * t });
    expect(leg.at(900)).toBe(0);
    expect(leg.at(1000)).toBe(0);
    expect(leg.at(1200)).toBeCloseTo(0.25);
    expect(leg.at(1400)).toBe(1);
    expect(leg.at(9000)).toBe(1);
    expect([leg.done(1399), leg.done(1400)]).toEqual([false, true]);
  });

  it("goes between any two places on its way", () => {
    const leg = createLeg({ now: 0, from: 0.8, to: 0, duration: 100, curve: (t) => t });
    expect(leg.at(50)).toBeCloseTo(0.4);
    expect(leg.speed(50)).toBeCloseTo(-0.008);
  });

  // Turned in the middle of its way, a camera that stopped dead and went back would jolt.
  it("turned while moving, keeps its speed through the turn and comes to rest where it is sent", () => {
    const out = createLeg({ now: 0, from: 0, to: 1, duration: 1000, curve: travel });
    const [at, speed] = [out.at(450), out.speed(450)];
    const back = createLeg({ now: 450, from: at, speed, to: 0, duration: 600, curve: travel });
    expect(back.at(450)).toBeCloseTo(at);
    expect(back.speed(450.5)).toBeCloseTo(speed, 3);
    expect(back.at(451)).toBeGreaterThan(at);
    expect(back.at(1050)).toBeCloseTo(0);
    expect(back.speed(1049.5)).toBeCloseTo(0, 3);
    for (const t of steps) {
      const here = back.at(450 + t * 600);
      expect(here).toBeGreaterThanOrEqual(0);
      expect(here).toBeLessThanOrEqual(1);
    }
  });
});
