// The accent picker's field (DESIGN.md, Interface Components): lightness from the top
// down, and to the right the share of the most chroma that lightness can show, so that
// every point of the field is a colour of its own. Pure.
import { hexToOklch, inGamut, oklchToHex } from "../../engine/colour";

/** The most chroma a screen can show at this lightness and hue. */
export function mostChroma(l: number, h: number): number {
  // White and black have none; the gamut check alone would grant them a sliver.
  if (l <= 0 || l >= 1) return 0;
  let low = 0;
  let high = 0.4;
  for (let i = 0; i < 16; i++) {
    const middle = (low + high) / 2;
    if (inGamut([l, middle, h])) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * `x` and `y` are shares of the field, from its top left. The most chroma is the same all
 * along a row, so what paints the whole field finds it once a row and hands it over.
 */
export const fromField = (x: number, y: number, h: number, most = mostChroma(1 - y, h)): string =>
  oklchToHex([1 - y, x * most, h]);

export function toField(hex: string): { x: number; y: number; h: number } {
  const [l, c, h] = hexToOklch(hex);
  const most = mostChroma(l, h);
  // A grey has no hue of its own; white and black have no chroma to take a share of.
  return { x: most > 0.001 ? Math.min(c / most, 1) : 0, y: Math.min(Math.max(1 - l, 0), 1), h };
}

/** Three or six hex digits, with or without the hash, as `#rrggbb`; else nothing. */
export function readHex(text: string): string | null {
  const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())?.[1].toLowerCase();
  if (!digits) return null;
  return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits}`;
}
