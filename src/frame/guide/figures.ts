// How a token's value reads as a figure in a guide: a stack of typefaces by its first name, a
// length in pixels, anything else as it is. The build writes the default look's with it, and the
// frame's script each look's after.

/** A token that is a length, which reads in pixels. */
export const LENGTH = /^(text|space|radius)-/;

export function shown(token: string, value: string): string {
  if (/^font-/.test(token)) return value.split('"')[1] ?? value;
  const said = value.trim();
  if (!LENGTH.test(token)) return said;
  // A fluid size reads as the largest it comes to, until the page has measured it.
  const largest = said.startsWith("clamp(") ? said.slice(said.lastIndexOf(",") + 1, -1).trim() : said;
  return largest.endsWith("rem") ? `${Math.round(parseFloat(largest) * 16)}px` : largest;
}
