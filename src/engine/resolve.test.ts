import { describe, expect, it } from "vitest";
import { contrast, parseOklch, type Oklch } from "./colour";
import { fixture, night, paper } from "./fixture";
import { resolve } from "./resolve";
import { defaultSettings } from "./settings";
import { TOKEN_NAMES } from "./types";

const settings = defaultSettings(fixture);

describe("resolve", () => {
  it("gives every shared name, and the theme's own", () => {
    const tokens = resolve(fixture, settings);
    for (const name of TOKEN_NAMES) expect(tokens[name], name).toBeDefined();
    expect(tokens["fixture-own"]).toBe("kept");
  });

  it("takes the colours of the base tone and says its scheme", () => {
    const tokens = resolve(fixture, { ...settings, base: "night" });
    expect(tokens.scheme).toBe("dark");
    expect(tokens["color-ground"]).toBe("oklch(0.22 0.03 260)");
  });

  it("carries the other tone under alt-, when the theme has both", () => {
    const tokens = resolve(fixture, { ...settings, base: "night" });
    expect(tokens["alt-scheme"]).toBe("light");
    expect(tokens["alt-color-ground"]).toBe("oklch(0.96 0.01 90)");
    expect(tokens["alt-color-accent-text"]).toBeDefined();
    const one = resolve({ ...fixture, baseTones: [paper] }, settings);
    expect(Object.keys(one).filter((name) => name.startsWith("alt-"))).toEqual([]);
  });

  it("takes a theme's own colours of a tone, and the other tone's under alt-", () => {
    const theme = { ...fixture, baseTones: [{ ...paper, own: { "fixture-desk": [0.5, 0.07, 250] as Oklch } }, { ...night, own: { "fixture-desk": [0.2, 0.04, 250] as Oklch } }] };
    const tokens = resolve(theme, settings);
    expect(tokens["fixture-desk"]).toBe("oklch(0.5 0.07 250)");
    expect(tokens["alt-fixture-desk"]).toBe("oklch(0.2 0.04 250)");
    expect(resolve(theme, { ...settings, base: "night" })["fixture-desk"]).toBe("oklch(0.2 0.04 250)");
  });

  it("writes a tone's own value that is not a colour as it stands", () => {
    const theme = { ...fixture, baseTones: [{ ...paper, own: { "fixture-blend": "multiply" } }, { ...night, own: { "fixture-blend": "screen" } }] };
    const tokens = resolve(theme, settings);
    expect(tokens["fixture-blend"]).toBe("multiply");
    expect(tokens["alt-fixture-blend"]).toBe("screen");
    expect(resolve(theme, { ...settings, base: "night" })["fixture-blend"]).toBe("screen");
  });

  it("takes each option's tokens, and the default cut's for an unknown id", () => {
    expect(resolve(fixture, { ...settings, density: "snug" })["space-md"]).toBe("snug-value");
    expect(resolve(fixture, { ...settings, density: "none" })["space-md"]).toBe("roomy-value");
    expect(resolve(fixture, { ...settings, type: "b" })["font-body"]).toBe('"Lora", serif');
  });

  it("keeps the accent the visitor chose, inside sRGB", () => {
    expect(resolve(fixture, { ...settings, accent: [0.7, 0.1, 200] })["color-accent"]).toBe("oklch(0.7 0.1 200)");
    const [, chroma] = parseOklch(resolve(fixture, { ...settings, accent: [0.7, 0.4, 150] })["color-accent"]);
    expect(chroma).toBeLessThan(0.3);
  });
});

describe("accent contrast (FR-12)", () => {
  // Every colour a hex field can give, sampled evenly.
  const steps = [0, 0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.9, 1];
  const chromas = [0, 0.04, 0.1, 0.18, 0.26, 0.37];
  const hues = Array.from({ length: 12 }, (_, i) => i * 30);
  const sample: Oklch[] = steps.flatMap((l) => chromas.flatMap((c) => hues.map((h): Oklch => [l, c, h])));

  it.each([paper, night])("holds for no accent of a wide sample to break, on $name", (tone) => {
    for (const accent of sample) {
      const tokens = resolve(fixture, { ...settings, base: tone.id, accent });
      const ratio = (a: string, b: string) => contrast(parseOklch(tokens[a]), parseOklch(tokens[b]));
      expect(ratio("color-on-accent", "color-accent"), accent.join()).toBeGreaterThanOrEqual(4.5);
      for (const surface of ["color-ground", "color-surface", "color-sunken", "color-accent-soft"]) {
        expect(ratio("color-accent-text", surface), `${accent.join()} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
