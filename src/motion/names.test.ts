import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CURVE, DURATION, STAGGER, stagger } from "./names";

const tokens = readFileSync(new URL("../shell/tokens.css", import.meta.url), "utf8");

describe("the motion engine's names", () => {
  it.each(Object.entries(DURATION))("lasts %s as long as the stylesheet says", (name, seconds) => {
    expect(tokens).toContain(`--transition-duration-${name}: ${seconds * 1000}ms;`);
  });

  it.each(Object.entries(CURVE))("draws %s as the stylesheet does", (name, curve) => {
    expect(tokens).toContain(`--ease-${name}: cubic-bezier(${curve});`);
  });

  it("starts a group 40 ms apart and never takes more than 400 ms over it", () => {
    expect(STAGGER).toEqual({ each: 0.04, most: 0.4 });
    expect(stagger(5)).toBeCloseTo(0.04);
    expect(stagger(30) * 29).toBeLessThanOrEqual(0.4);
  });
});
