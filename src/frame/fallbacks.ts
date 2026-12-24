// A theme's typefaces come after the first paint. Until then each is stood in for by a face of
// the same measure, named "<family> Fallback" in the theme's stacks, so that nothing moves when
// it arrives. next/font makes such a face from Arial alone, and a machine without Arial then
// takes a wider one. These say the same measure again and also find the free faces drawn to the
// widths of Arial and of Times. A face drawn in one width has no fallback: "monospace" is it.
import { calculateSizeAdjustValues } from "next/dist/server/font-utils.js";
import type { Theme } from "../engine/types";

const LOCAL: Record<string, string[]> = {
  Arial: ["Arial", "Liberation Sans", "Arimo"],
  "Times New Roman": ["Times New Roman", "Liberation Serif", "Tinos"],
};

/** The families a theme's stacks name a fallback for. */
function standIns(theme: Theme): string[] {
  const stacks = [theme.tokens, ...theme.pairs.map((pair) => pair.tokens)].flatMap((tokens) => Object.values(tokens));
  return [...new Set(stacks.flatMap((stack) => [...stack.matchAll(/"([^"]+) Fallback"/g)].map(([, family]) => family)))];
}

/** The `@font-face` rule of one family's fallback. */
export function fallbackFace(family: string): string {
  const { fallbackFont, sizeAdjust, ascent, descent, lineGap } = calculateSizeAdjustValues(family);
  const src = LOCAL[fallbackFont].map((face) => `local("${face}")`).join(",");
  return `@font-face{font-family:"${family} Fallback";src:${src};size-adjust:${sizeAdjust}%;ascent-override:${ascent}%;descent-override:${descent}%;line-gap-override:${lineGap}%}`;
}

/** The `@font-face` rules of a theme's fallbacks. */
export const fallbackFaces = (theme: Theme): string => standIns(theme).map(fallbackFace).join("\n");
