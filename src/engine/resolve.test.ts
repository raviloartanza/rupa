import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { hexToOklch } from "./colour";
import { defaultLook } from "./look";
import { resolve } from "./resolve";
import { TOKEN_NAMES, type Look } from "./types";

const looks: Look[] = [
  ...theme.palettes.flatMap((palette) => theme.pairs.map((pair) => ({ palette: palette.id, pair: pair.id }))),
  { palette: { own: hexToOklch("c2410c") }, pair: "gauge" },
];

describe("resolve", () => {
  it("gives every look of the theme the same names: the shared ones and the theme's own", () => {
    for (const look of looks) {
      const tokens = resolve(theme, look);
      const names = Object.keys(tokens).filter((name) => !name.startsWith(`${theme.slug}-`));
      expect(names.sort(), JSON.stringify(look)).toEqual([...TOKEN_NAMES].sort());
      for (const value of Object.values(tokens)) expect(value).not.toBe("");
      expect(Object.keys(tokens).filter((name) => name.startsWith("fixture-")).sort()).toEqual(["fixture-glow", "fixture-hero-height"]);
    }
  });

  it("is pure: the same look gives the same tokens, and the theme is left as it was", () => {
    const before = JSON.stringify(theme);
    expect(resolve(theme, looks[7])).toEqual(resolve(theme, looks[7]));
    expect(JSON.stringify(theme)).toBe(before);
  });

  it("changes the faces with the pair and the colours with the palette, and nothing else", () => {
    const standard = resolve(theme, defaultLook(theme));
    const changed = (look: Look) => Object.entries(resolve(theme, look)).filter(([name, value]) => standard[name] !== value).map(([name]) => name);
    for (const name of changed({ palette: "chalk", pair: "almanac" })) expect(name).toMatch(/^(font|weight|leading|tracking)-/);
    for (const name of changed({ palette: "night", pair: "plain" })) expect(name).toMatch(/^(scheme$|color-|fixture-glow$)/);
    expect(resolve(theme, { palette: "night", pair: "plain" }).scheme).toBe("dark");
  });

  it("gives the default for an id the theme does not have", () => {
    expect(resolve(theme, { palette: "nope", pair: "nope" })).toEqual(resolve(theme, defaultLook(theme)));
  });
});
