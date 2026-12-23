import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, oklchToHex, parseOklch } from "../engine/colour";
import { CURVE, DURATION } from "../motion/names";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("./tokens.css");

/** DESIGN.md, Color: each token's value in Light and in Dark. Black and white do not change. */
const colours: Record<string, [light: string, dark?: string]> = {
  black: ["0.17 0.008 50"],
  white: ["0.93 0.012 85"],
  ground: ["0.93 0.012 85", "0.17 0.008 50"],
  ink: ["0.17 0.008 50", "0.93 0.012 85"],
  raised: ["0.97 0.006 85", "0.24 0.008 55"],
  "ink-soft": ["0.43 0.012 60", "0.75 0.012 80"],
  line: ["0.84 0.012 85", "0.33 0.008 60"],
  edge: ["0.57 0.012 70", "0.58 0.01 70"],
  danger: ["0.5 0.17 27", "0.74 0.14 27"],
};

const modes = ["Light", "Dark"] as const;
const value = (name: string, mode: (typeof modes)[number]) => {
  const [light, dark = light] = colours[name];
  return parseOklch(`oklch(${mode === "Light" ? light : dark})`);
};

describe("the shell's colours", () => {
  it.each(Object.entries(colours))("--color-%s holds the values of DESIGN.md", (name, [light, dark]) => {
    expect(css).toContain(`--color-${name}: ${dark ? `light-dark(oklch(${light}), oklch(${dark}))` : `oklch(${light})`};`);
  });

  it("converts the two colours of the logos to the logos' own hex", () => {
    const fill = (file: string) => read(`../assets/${file}`).match(/path [^>]*fill="(#\w+)"/)?.[1].toLowerCase();
    expect(oklchToHex(value("black", "Light"))).toBe(fill("rupa_black.svg"));
    expect(oklchToHex(value("white", "Light"))).toBe(fill("rupa_white.svg"));
  });

  it.each(modes)("every text pair reaches 4.5:1 and every control border 3:1 in %s", (mode) => {
    for (const surface of ["ground", "raised"]) {
      for (const text of ["ink", "ink-soft", "danger"]) {
        expect(contrast(value(text, mode), value(surface, mode)), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(value("edge", mode), value(surface, mode)), `edge on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("measures the lowest pairs as DESIGN.md states them", () => {
    expect(contrast(value("danger", "Light"), value("ground", "Light"))).toBeCloseTo(5.33, 1);
    expect(contrast(value("edge", "Light"), value("ground", "Light"))).toBeCloseTo(3.64, 1);
  });
});

describe("the shell's motion", () => {
  it("has the same durations and curves for CSS as for GSAP", () => {
    for (const [name, seconds] of Object.entries(DURATION)) expect(css).toContain(`--transition-duration-${name}: ${seconds * 1000}ms;`);
    for (const [name, curve] of Object.entries(CURVE)) expect(css).toContain(`--ease-${name}: cubic-bezier(${curve});`);
  });
});
