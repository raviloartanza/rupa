// Colour in OKLCH: to and from sRGB with Björn Ottosson's OKLab matrices, and the
// contrast of WCAG 2.

/** Lightness 0 to 1, chroma, hue in degrees, and an alpha where the colour is not opaque. */
export type Oklch = [l: number, c: number, h: number, alpha?: number];

export function parseOklch(text: string): Oklch {
  const match = text.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)\s*)?\)/);
  if (!match) throw new Error(`Not an oklch() colour: ${text}`);
  const colour: Oklch = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (match[4] !== undefined) colour.push(Number(match[4]));
  return colour;
}

export function formatOklch([l, c, h, alpha]: Oklch): string {
  const short = (value: number, places: number) => String(Number(value.toFixed(places)));
  const opacity = alpha === undefined ? "" : ` / ${short(alpha, 2)}`;
  return `oklch(${short(l, 3)} ${short(c, 3)} ${short(h, 1)}${opacity})`;
}

/** Linear-light sRGB; a channel outside 0 to 1 means the colour is outside sRGB. */
function linear([l, c, h]: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function inGamut(colour: Oklch): boolean {
  return linear(colour).every((channel) => channel >= -1e-4 && channel <= 1 + 1e-4);
}

/** The colour as sRGB can show it: the same lightness and hue, with chroma lowered until it fits. */
export function toGamut(colour: Oklch): Oklch {
  if (inGamut(colour)) return colour;
  const [l, c, h, alpha] = colour;
  let low = 0;
  let high = c;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (inGamut([l, middle, h])) low = middle;
    else high = middle;
  }
  return alpha === undefined ? [l, low, h] : [l, low, h, alpha];
}

export function oklchToHex(colour: Oklch): string {
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  const hex = linear(toGamut(colour)).map((x) => Math.round(gamma(clamp(x)) * 255).toString(16).padStart(2, "0"));
  return `#${hex.join("")}`;
}

/** From "#rrggbb" or "rrggbb". */
export function hexToOklch(hex: string): Oklch {
  const digits = hex.replace("#", "");
  const [red, green, blue] = [0, 2, 4].map((at) => {
    const x = parseInt(digits.slice(at, at + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const b = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  return [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}

/** The WCAG 2 contrast ratio of two opaque colours. */
export function contrast(a: Oklch, b: Oklch): number {
  const luminance = (colour: Oklch) => {
    const [red, green, blue] = linear(colour).map(clamp);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
