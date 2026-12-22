import { describe, expect, it } from "vitest";
import { hexToOklch, inGamut } from "../../engine/colour";
import { fromField, mostChroma, readHex, toField } from "./colour-field";

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

describe("the accent field", () => {
  it("finds the most chroma a lightness and hue can show", () => {
    for (const [l, h] of [[0.2, 30], [0.5, 150], [0.72, 260], [0.95, 100]]) {
      const c = mostChroma(l, h);
      expect(inGamut([l, c, h]), `${l} ${h}`).toBe(true);
      expect(inGamut([l, c + 0.01, h]), `${l} ${h}`).toBe(false);
    }
    expect(mostChroma(1, 40)).toBeLessThan(0.002);
    expect(mostChroma(0, 40)).toBeLessThan(0.002);
  });

  it("gives a colour for every point, and the point of that colour again", () => {
    for (const hex of ["#e8703a", "#2255cc", "#111111", "#f5f0e6", "#00ff66", "#ff00aa", "#808080", "#000000", "#ffffff"]) {
      const { x, y, h } = toField(hex);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
      const back = fromField(x, y, h);
      channels(back).forEach((value, i) => expect(Math.abs(value - channels(hex)[i]), `${hex} to ${back}`).toBeLessThanOrEqual(2));
    }
  });

  it("is light at the top, dark at the foot, and stronger to the right", () => {
    expect(fromField(0.5, 0, 200)).toBe("#ffffff");
    expect(fromField(0.5, 1, 200)).toBe("#000000");
    expect(hexToOklch(fromField(1, 0.4, 260))[1]).toBeGreaterThan(hexToOklch(fromField(0.2, 0.4, 260))[1]);
  });
});

describe("a typed colour", () => {
  it("takes three or six hex digits, with or without the hash", () => {
    expect(readHex("#E8703A")).toBe("#e8703a");
    expect(readHex("  e8703a ")).toBe("#e8703a");
    expect(readHex("#fa0")).toBe("#ffaa00");
  });

  it("takes nothing else", () => {
    for (const text of ["", "#", "#12345", "#1234567", "red", "oklch(1 0 0)", "<script>", "#ggg"]) expect(readHex(text), text).toBeNull();
  });
});
