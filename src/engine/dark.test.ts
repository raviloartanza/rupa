import { describe, expect, it } from "vitest";
import { theme as fixture } from "../../tests/fixtures/theme/theme";
import { themes } from "../themes";
import { contrast, hexToOklch, inGamut, parseOklch } from "./colour";
import { darkOf } from "./dark";
import type { Look, Theme } from "./types";

const look = (of: Theme, palette: Look["palette"] = of.palettes[0].id): Look => ({ palette, pair: of.pairs[0].id });
const dark = (of: Theme, palette?: Look["palette"]) => parseOklch(darkOf(of, look(of, palette)));
const named = (slug: string) => themes.find((one) => one.slug === slug)!;
/** The shell's white, in which a theme's name stands on its dark. */
const white = parseOklch("oklch(0.93 0.012 85)");
const owns = ["ff0000", "00ff00", "0000ff", "ffff00", "00ffff", "ff00ff", "000000", "ffffff", "808080", "7a1f5c"].map((hex) => ({ own: hexToOklch(hex) }));

describe("the dark of a theme", () => {
  it.each([...themes, fixture].map((of) => [of.slug, of] as const))("is nearly black, of little colour, and carries white words, in every look of %s", (_, of) => {
    for (const palette of [...of.palettes.map((one) => one.id), ...owns]) {
      const colour = dark(of, palette);
      const said = `${JSON.stringify(palette)}: ${darkOf(of, look(of, palette))}`;
      expect(colour[0], said).toBeGreaterThanOrEqual(0.13);
      expect(colour[0], said).toBeLessThanOrEqual(0.17);
      expect(colour[1], said).toBeLessThanOrEqual(0.04);
      expect(colour[3], said).toBeUndefined();
      expect(inGamut(colour), said).toBe(true);
      expect(contrast(white, colour), said).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("is a blackish brown for Object Stage and a night blue for Toy World as they open", () => {
    expect(dark(named("object-stage"))[2]).toBe(60);
    expect(dark(named("toy-world"))[2]).toBe(280);
  });

  it("is the ground's own where the ground is dark already, so that no look lights up out of it", () => {
    expect(dark(named("object-stage"), "moon")[2]).toBe(255);
    expect(dark(named("toy-world"), "lantern")[2]).toBe(278);
    expect(dark(named("kinetic-type"), "night")[2]).toBe(165);
  });

  it("takes its colour from the role the theme names where the ground is light", () => {
    expect(dark(named("kinetic-type"), "cobalt")[2]).toBe(265);
    expect(dark(named("toy-world"), "harvest")[2]).toBe(45);
  });

  it("takes it from the ground where the theme names no role", () => {
    const light = fixture.palettes.find((palette) => palette.tone === "light")!;
    expect(fixture.dark).toBeUndefined();
    expect(dark(fixture, light.id)[2]).toBeCloseTo(light.colours.ground[2], 0);
  });

  it("follows the visitor's own colour", () => {
    const of = named("toy-world");
    expect(dark(of, { own: hexToOklch("00aa55") })[2]).not.toBe(dark(of, { own: hexToOklch("aa0055") })[2]);
  });
});
