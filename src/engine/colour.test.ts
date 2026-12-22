import { describe, expect, it } from "vitest";
import { contrast, formatOklch, hexToOklch, inGamut, oklchToHex, parseOklch, toGamut } from "./colour";

describe("hex and OKLCH", () => {
  const hexes = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#120e0c", "#ebe7df", "#7f7f7f", "#fe0180", "#010203"];

  it.each(hexes)("%s survives the way to OKLCH and back", (hex) => {
    expect(oklchToHex(hexToOklch(hex))).toBe(hex);
  });

  it("survives for every colour of a wide sample", () => {
    const steps = [0, 51, 102, 153, 204, 255];
    for (const red of steps)
      for (const green of steps)
        for (const blue of steps) {
          const hex = "#" + [red, green, blue].map((x) => x.toString(16).padStart(2, "0")).join("");
          expect(oklchToHex(hexToOklch(hex))).toBe(hex);
        }
  });
});

describe("gamut", () => {
  it("brings a colour into sRGB by lowering its chroma alone", () => {
    const [l, c, h] = toGamut([0.7, 0.4, 150]);
    expect([l, h]).toEqual([0.7, 150]);
    expect(c).toBeLessThan(0.4);
    expect(c).toBeGreaterThan(0.15);
    expect(inGamut([l, c, h])).toBe(true);
    expect(inGamut([0.7, 0.4, 150])).toBe(false);
  });

  it("leaves a colour that is inside as it is", () => {
    expect(toGamut([0.6, 0.05, 40])).toEqual([0.6, 0.05, 40]);
  });
});

describe("contrast and text", () => {
  it("measures black on white as 21", () => {
    expect(contrast([0, 0, 0], [1, 0, 0])).toBeCloseTo(21, 0);
  });

  it("writes a colour as CSS reads it, with its alpha when it has one", () => {
    expect(formatOklch([0.723456, 0.16049, 34.96])).toBe("oklch(0.723 0.16 35)");
    expect(formatOklch([0.5, 0.09, 255, 0.16])).toBe("oklch(0.5 0.09 255 / 0.16)");
  });

  it("reads what it writes", () => {
    expect(parseOklch("oklch(0.723 0.16 35)")).toEqual([0.723, 0.16, 35]);
  });
});
