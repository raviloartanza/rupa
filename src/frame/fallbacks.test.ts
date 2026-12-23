import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { fallbackFaces } from "./fallbacks";

describe("the stand-in faces of a frame", () => {
  const css = fallbackFaces(theme);

  it("declare one for every family a pair's stacks name a fallback for", () => {
    for (const pair of theme.pairs) {
      for (const family of [pair.heading, pair.text]) expect(css).toContain(`font-family:"${family} Fallback";`);
    }
    expect(css.match(/@font-face/g)).toHaveLength(new Set(theme.pairs.flatMap((pair) => [pair.heading, pair.text])).size);
  });

  it("measure each against a free face of the same widths, too", () => {
    expect(css).toMatch(/local\("Arial"\),local\("Liberation Sans"\),local\("Arimo"\)/);
    expect(css).toMatch(/size-adjust:[\d.]+%;ascent-override:[\d.]+%;descent-override:[\d.]+%;line-gap-override:[\d.]+%/);
  });
});
