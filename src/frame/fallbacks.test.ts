import { describe, expect, it } from "vitest";
import { themes } from "../themes";
import { fallbackFaces, standIns } from "./fallbacks";

/** Families drawn in one width, which the browser's own monospace stands in for. */
const MONOSPACED = ["B612 Mono", "IBM Plex Mono", "JetBrains Mono", "Overpass Mono", "Share Tech Mono", "VT323"];

describe.each(themes)("$name", (theme) => {
  const stacks = [theme.tokens, ...theme.types.map((type) => type.tokens)].flatMap((tokens) =>
    Object.entries(tokens).filter(([name]) => name.includes("font-")),
  );

  it("names a stand-in right after every typeface, but one drawn in one width", () => {
    for (const [name, stack] of stacks) {
      const [first, second] = stack.split(",").map((family) => family.trim().replaceAll('"', ""));
      if (MONOSPACED.includes(first)) expect(stack, name).toContain("monospace");
      // Arimo is itself drawn to Arial's widths, so Arial stands in for it as it is.
      else if (first !== "Arimo") expect(second, `${name}: ${stack}`).toBe(`${first} Fallback`);
    }
  });

  it("makes a face of the same measure for each, from a font most machines have", () => {
    const faces = fallbackFaces(theme);
    for (const family of standIns(theme)) {
      expect(faces).toContain(`font-family:"${family} Fallback"`);
    }
    expect(faces).not.toMatch(/undefined|NaN/);
    if (faces) expect(faces).toMatch(/local\("Liberation (?:Sans|Serif)"\)/);
  });
});
