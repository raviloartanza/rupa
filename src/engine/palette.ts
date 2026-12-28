// The colours of a look: one of the theme's palettes, or one made from the visitor's own
// colour. Contrast is computed, never guessed, so that no colour can break it (FR-18).
import { contrast, formatOklch, inGamut, parseOklch, toGamut, type Oklch } from "./colour";
import type { ColourName, Colours, FullColours, Look, Palette, Theme, Tone } from "./types";

type Name = keyof FullColours;

const GROUNDS = ["ground", "surface", "sunken"] as const;
const STATUSES = ["positive", "caution", "danger"] as const;

/** Every pair a palette has to hold: what is read, on what, and how strongly. */
export const PAIRS: [on: Name, under: Name, least: number][] = [
  ...GROUNDS.flatMap((under) => [
    ["ink", under, 4.5] as [Name, Name, number],
    ["ink-soft", under, 4.5] as [Name, Name, number],
    ["accent-text", under, 4.5] as [Name, Name, number],
    ["edge", under, 3] as [Name, Name, number],
  ]),
  ["ink", "accent-soft", 4.5],
  ["ink-soft", "accent-soft", 4.5],
  ["accent-text", "accent-soft", 4.5],
  ["on-accent", "accent", 4.5],
  ...STATUSES.flatMap((status) => [
    [status, "ground", 4.5] as [Name, Name, number],
    [status, "surface", 4.5] as [Name, Name, number],
    [status, `${status}-soft`, 4.5] as [Name, Name, number],
    ["ink", `${status}-soft`, 4.5] as [Name, Name, number],
  ]),
  // Not text: an accent fill only has to be seen as a shape of its own.
  ["accent", "ground", 1.5],
  ["accent", "surface", 1.5],
];

/** The colour as it will be written, so that contrast is measured on the value in use. */
export function written(colour: Oklch): Oklch {
  let out = parseOklch(formatOklch(toGamut(colour)));
  // Rounding to three places can step a hair outside what a screen shows.
  while (!inGamut(out) && out[1] > 0) {
    out = parseOklch(formatOklch(out[3] === undefined ? [out[0], out[1] - 0.001, out[2]] : [out[0], out[1] - 0.001, out[2], out[3]]));
  }
  return out;
}

/** The least contrast of one colour against several. */
const against = (colour: Oklch, others: Oklch[]) => Math.min(...others.map((other) => contrast(colour, other)));

/**
 * The colour with its lightness moved as little as it takes to read on every one of
 * `others`. Where no lightness does, black or white, whichever reads better.
 */
function reach(colour: Oklch, others: Oklch[], least: number): Oklch {
  const [l, c, h, alpha] = colour;
  const at = (lightness: number): Oklch => written(alpha === undefined ? [lightness, c, h] : [lightness, c, h, alpha]);
  if (against(colour, others) >= least) return colour;
  for (let step = 1; step <= 100; step++) {
    for (const lightness of [l - step / 100, l + step / 100]) {
      if (lightness < 0 || lightness > 1) continue;
      const moved = at(lightness);
      if (against(moved, others) >= least) return moved;
    }
  }
  const [black, white]: Oklch[] = [[0, 0, 0], [1, 0, 0]];
  return against(black, others) > against(white, others) ? black : white;
}

/** The text colour on a fill: tinted near-black or near-white, else pure black or white. */
function textOn(fill: Oklch): Oklch {
  const [, c, h] = fill;
  const best = (candidates: Oklch[]) => candidates.sort((a, b) => contrast(b, fill) - contrast(a, fill))[0];
  const tinted = best([written([0.17, Math.min(c * 0.3, 0.04), h]), written([0.99, Math.min(c * 0.1, 0.01), h])]);
  return contrast(tinted, fill) >= 4.5 ? tinted : best([[0, 0, 0], [1, 0, 0]]);
}

/** The three colours the accent gives: text on it, itself as text, and its quiet fill. */
function derive(colours: Colours, tone: Tone): FullColours {
  const [, c, h] = colours.accent;
  const light = tone === "light";
  let soft = written(light ? [0.93, Math.min(c * 0.4, 0.06), h] : [0.3, Math.min(c * 0.5, 0.07), h]);
  // The fill gives way to the text that stands on it, towards the ground's side.
  for (let step = 0; step < 40 && against(soft, [colours.ink, colours["ink-soft"]]) < 4.5; step++) {
    soft = written([Math.min(1, Math.max(0, soft[0] + (light ? 0.01 : -0.01))), soft[1], soft[2]]);
  }
  const surfaces = [...GROUNDS.map((name) => colours[name]), soft];
  return { ...colours, "on-accent": textOn(colours.accent), "accent-soft": soft, "accent-text": reach(colours.accent, surfaces, 4.5) };
}

/** Turns a hue towards another by a share of the shorter way round. */
function turned([l, c, h, alpha]: Oklch, towards: number, share: number): Oklch {
  const way = ((towards - h + 540) % 360) - 180;
  const hue = (h + way * share + 360) % 360;
  return written(alpha === undefined ? [l, c, hue] : [l, c, hue, alpha]);
}

/** Below this chroma a colour is a grey, and its hue means nothing. */
const GREY = 0.03;

/**
 * A palette from one colour (docs/ARCHITECTURE.md, Data Model): the colour is the accent,
 * the other colours of the default palette turn their hue towards it by the theme's share,
 * and lightness moves until every pair has its contrast. The colours of status keep their
 * hue, since it carries their meaning.
 */
function fromOwn(theme: Theme, own: Oklch): { tone: Tone; colours: FullColours; own: Record<string, string> } {
  const base = theme.palettes[0];
  const share = own[1] < GREY ? 0 : theme.turn;
  const turn = (colour: Oklch) => (share ? turned(colour, own[2], share) : written(colour));
  const colours = Object.fromEntries(
    (Object.entries(base.colours) as [ColourName, Oklch][]).map(([name, colour]) => [
      name,
      STATUSES.some((status) => name.startsWith(status)) ? colour : turn(colour),
    ]),
  ) as Colours;
  const grounds = GROUNDS.map((name) => colours[name]);
  colours.ink = reach(colours.ink, grounds, 4.5);
  colours["ink-soft"] = reach(colours["ink-soft"], grounds, 4.5);
  colours.edge = reach(colours.edge, grounds, 3);
  for (const status of STATUSES) {
    colours[`${status}-soft`] = reach(colours[`${status}-soft`], [colours.ink], 4.5);
    colours[status] = reach(colours[status], [colours.ground, colours.surface, colours[`${status}-soft`]], 4.5);
  }
  colours.accent = reach(written([own[0], own[1], own[2]]), [colours.ground, colours.surface], 1.5);

  const values = Object.entries(base.own ?? {}).map(([name, value]) => [
    name,
    value.startsWith("oklch(") ? formatOklch(turn(parseOklch(value))) : value,
  ]);
  return { tone: base.tone, colours: derive(colours, base.tone), own: Object.fromEntries(values) };
}

/** The palette of that id, else the default one. */
export const paletteById = (theme: Theme, id: string): Palette => theme.palettes.find((palette) => palette.id === id) ?? theme.palettes[0];

export function coloursOf(theme: Theme, choice: Look["palette"]): { tone: Tone; colours: FullColours; own: Record<string, string> } {
  if (typeof choice !== "string") return fromOwn(theme, choice.own);
  const palette = paletteById(theme, choice);
  return { tone: palette.tone, colours: derive(palette.colours, palette.tone), own: palette.own ?? {} };
}
