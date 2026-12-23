import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { contrast, hexToOklch, inGamut, parseOklch, type Oklch } from "./colour";
import { coloursOf, PAIRS } from "./palette";
import type { FullColours, Theme } from "./types";

/** The pairs a set of colours fails, as words, so that a failure says which. */
const failures = (colours: FullColours) =>
  PAIRS.flatMap(([on, under, least]) => {
    const ratio = contrast(colours[on], colours[under]);
    return ratio >= least ? [] : [`${on} on ${under}: ${ratio.toFixed(2)} < ${least}`];
  });

/** A wide sample of what a visitor may enter: a grid of sRGB, its corners included. */
const sample: Oklch[] = [];
for (const red of ["00", "20", "40", "60", "80", "a0", "c0", "e0", "ff"]) {
  for (const green of ["00", "20", "40", "60", "80", "a0", "c0", "e0", "ff"]) {
    for (const blue of ["00", "20", "40", "60", "80", "a0", "c0", "e0", "ff"]) sample.push(hexToOklch(red + green + blue));
  }
}

/** The fixture with an all-colour ground that stays, and one that turns all the way. */
const themes: [string, Theme][] = [["turning by its share", theme], ["all of one colour", { ...theme, turn: 1 }], ["keeping its ground", { ...theme, turn: 0 }]];
const native = (tone: "light" | "dark") => (of: Theme): Theme => {
  const first = of.palettes.find((palette) => palette.tone === tone)!;
  return { ...of, palettes: [first, ...of.palettes.filter((palette) => palette !== first)] };
};

describe("the colours of a look", () => {
  it.each(theme.palettes.map((palette) => [palette.id]))("holds every pair in the palette %s", (id) => {
    expect(failures(coloursOf(theme, id).colours)).toEqual([]);
  });

  it.each(themes)("holds every pair for any own colour, %s, in light", (_, of) => {
    const broken = sample.flatMap((own) => failures(coloursOf(native("light")(of), { own }).colours).map((what) => `${own.join()} ${what}`));
    expect(broken).toEqual([]);
  });

  it.each(themes)("holds every pair for any own colour, %s, in dark", (_, of) => {
    const broken = sample.flatMap((own) => failures(coloursOf(native("dark")(of), { own }).colours).map((what) => `${own.join()} ${what}`));
    expect(broken).toEqual([]);
  });

  it("gives colours a screen can show", () => {
    for (const own of sample.filter((_, i) => i % 7 === 0)) {
      for (const colour of Object.values(coloursOf(theme, { own }).colours)) expect(inGamut(colour)).toBe(true);
    }
  });

  it("makes the own colour the accent where it can be seen on the ground", () => {
    const own = hexToOklch("0f7a6c");
    const { accent } = coloursOf(theme, { own }).colours;
    expect(accent[2]).toBeCloseTo(own[2], 0);
    expect(accent[0]).toBeCloseTo(own[0], 2);
  });

  it("moves an own colour that would vanish into the ground", () => {
    const { accent, ground } = coloursOf(theme, { own: hexToOklch("ffffff") }).colours;
    expect(contrast(accent, ground)).toBeGreaterThanOrEqual(1.5);
  });

  it("turns the hue of the other colours by the theme's share, and keeps the colours of status", () => {
    const base = theme.palettes[0].colours;
    const own = hexToOklch("d0571f");
    const { colours, own: named } = coloursOf(theme, { own });
    const way = (from: number, to: number) => ((to - from + 540) % 360) - 180;
    expect(way(base.ground[2], colours.ground[2])).toBeCloseTo(way(base.ground[2], own[2]) * theme.turn, 0);
    expect(colours.positive[2]).toBeCloseTo(base.positive[2], 0);
    expect(colours.danger[2]).toBeCloseTo(base.danger[2], 0);
    expect(parseOklch(named["fixture-glow"])[2]).not.toBeCloseTo(262, 0);
  });

  it("turns nothing towards a grey, which has no hue", () => {
    expect(coloursOf(theme, { own: hexToOklch("777777") }).colours.ground).toEqual(coloursOf(theme, "chalk").colours.ground);
  });
});
