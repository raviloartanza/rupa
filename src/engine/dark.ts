// The dark a theme is entered and left through (DESIGN.md, Into the theme): nearly black, but
// of the theme, so that every palette and every own colour gives a fitting one by itself.
import { formatOklch } from "./colour";
import { coloursOf, written } from "./palette";
import type { Look, Theme } from "./types";

/** The lightness a dark is kept within, and what a light ground is darkened to. */
const [DEEPEST, MIDDLE, LIGHTEST] = [0.13, 0.15, 0.17];
/** As much colour as a dark has and still reads as dark. */
const COLOUR = 0.04;
/** A ground below this is dark already. */
const DARK_GROUND = 0.4;

/**
 * The dark of a look, as `oklch()`. A dark ground gives its own, so that the page comes out of
 * it without growing lighter and dark again. A light one gives the hue of the role the theme
 * names (`Theme.dark`), or else its own.
 */
export function darkOf(theme: Theme, look: Look): string {
  const { colours } = coloursOf(theme, look.palette);
  const ground = colours.ground;
  const own = ground[0] < DARK_GROUND;
  const [, chroma, hue] = own ? ground : colours[theme.dark ?? "ground"];
  const lightness = own ? Math.min(LIGHTEST, Math.max(DEEPEST, ground[0])) : MIDDLE;
  return formatOklch(written([lightness, Math.min(chroma, COLOUR), hue]));
}
