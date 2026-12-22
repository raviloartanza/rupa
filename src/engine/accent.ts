// The four accent colours, derived from the visitor's one. Contrast is computed, never
// guessed, so any accent keeps the text readable (FR-12).
import { contrast, formatOklch, parseOklch, toGamut, type Oklch } from "./colour";
import type { BaseTone, Tokens } from "./types";

/** The colour as it will be written, so contrast is measured on the value that is used. */
const written = (colour: Oklch) => parseOklch(formatOklch(toGamut(colour)));

/** The darker or the lighter text colour, whichever contrasts more. */
function textOn([, c, h]: Oklch, surface: Oklch): Oklch {
  const best = (candidates: Oklch[]) => candidates.sort((a, b) => contrast(b, surface) - contrast(a, surface))[0];
  const tinted = best([written([0.17, Math.min(c * 0.3, 0.04), h]), written([0.99, Math.min(c * 0.1, 0.01), h])]);
  // A middle lightness can defeat both tinted ones; pure black or white always reaches 4.5:1.
  return contrast(tinted, surface) >= 4.5 ? tinted : best([[0, 0, 0], [1, 0, 0]]);
}

export function accentTokens(accent: Oklch, tone: BaseTone): Tokens {
  const fill = written([accent[0], accent[1], accent[2]]);
  const [l, c, h] = fill;
  const light = tone.tone === "light";
  const soft = written(light ? [0.93, Math.min(c * 0.4, 0.06), h] : [0.34, Math.min(c * 0.5, 0.08), h]);

  // The accent as text: moved in lightness until it reads on every surface text stands on.
  const surfaces = [tone.colours.ground, tone.colours.surface, tone.colours.sunken, soft];
  const reads = (colour: Oklch) => surfaces.every((surface) => contrast(colour, surface) >= 4.5);
  let text = fill;
  for (let step = 1; !reads(text) && step <= 100; step++) {
    text = written([Math.min(1, Math.max(0, l + (light ? -step : step) / 100)), c, h]);
  }

  return {
    "color-accent": formatOklch(fill),
    "color-on-accent": formatOklch(textOn(fill, fill)),
    "color-accent-text": formatOklch(text),
    "color-accent-soft": formatOklch(soft),
  };
}
