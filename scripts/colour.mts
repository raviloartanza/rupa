// OKLCH to sRGB with Björn Ottosson's OKLab matrices, for the places where a
// format asks for hex and for measuring contrast.

export type Oklch = [l: number, c: number, h: number];

export function parseOklch(text: string): Oklch {
  const match = text.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
  if (!match) throw new Error(`Not an oklch() colour: ${text}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Linear-light sRGB, each channel from 0 to 1; a channel outside sRGB is cut to it. */
function linear([l, c, h]: Oklch): number[] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ].map((channel) => Math.min(1, Math.max(0, channel)));
}

export function oklchToHex(colour: Oklch): string {
  const gamma = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  const hex = linear(colour).map((x) => Math.round(gamma(x) * 255).toString(16).padStart(2, "0"));
  return `#${hex.join("")}`;
}

/** The WCAG 2 contrast ratio of two colours. */
export function contrast(a: Oklch, b: Oklch): number {
  const luminance = (colour: Oklch) => {
    const [red, green, blue] = linear(colour);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
