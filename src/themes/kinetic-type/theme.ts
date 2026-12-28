// Kinetic Type: the programme of a festival for type and print. Each palette is a poster of its
// own, in three fields that the days turn between: paper, colour, and ink.
import type { Oklch } from "../../engine/colour";
import type { Colours, Pair, Theme } from "../../engine/types";

/** The colours of status on a light ground, and on a dark one. */
const STATUS = {
  light: {
    positive: [0.45, 0.11, 150], "positive-soft": [0.92, 0.06, 150],
    caution: [0.46, 0.1, 65], "caution-soft": [0.92, 0.08, 90],
    danger: [0.5, 0.18, 27], "danger-soft": [0.92, 0.045, 25],
  },
  dark: {
    positive: [0.82, 0.14, 150], "positive-soft": [0.3, 0.06, 150],
    caution: [0.85, 0.13, 85], "caution-soft": [0.31, 0.06, 75],
    danger: [0.77, 0.14, 28], "danger-soft": [0.31, 0.08, 25],
  },
} satisfies Record<string, Partial<Colours>>;

/** A light poster: its paper, its ink, and the colour it shouts in. */
const poster = (ground: Oklch, ink: Oklch, accent: Oklch): Colours => {
  const [l, c, h] = ground;
  return {
    ...STATUS.light,
    ground,
    surface: [Math.min(1, l + 0.02), c * 0.7, h],
    sunken: [l - 0.04, c * 1.1, h],
    ink,
    "ink-soft": [0.4, Math.min(ink[1] + 0.02, 0.06), ink[2]],
    line: [l - 0.12, c, h],
    edge: [0.48, Math.min(ink[1] + 0.02, 0.06), ink[2]],
    accent,
    shadow: [0, 0, 0, 0],
    scrim: [ink[0], ink[1], ink[2], 0.62],
  };
};

/** Each pair: a display face with an axis that moves widely, and how far it moves. The stretch
    pair is what a word of a control takes at rest and when it is pointed at; `axes` is what
    Google Fonts is asked for, so that the word can move. */
const pair = (id: string, name: string, heading: string, text: string, generic: "serif" | "sans-serif", widths: string, more: Record<string, string>, axes: Record<string, string>): Pair => {
  const [narrow, wide] = widths.split(" ");
  return {
    id,
    name,
    heading,
    text,
    axes,
    tokens: {
      "font-display": `"${heading}", "${heading} Fallback", ${generic}`,
      "font-body": `"${text}", "${text} Fallback", ${text === heading ? generic : "sans-serif"}`,
      "weight-display": "900",
      "weight-heading": "800",
      "weight-body": "400",
      "weight-strong": "700",
      "leading-display": "0.95",
      "leading-body": "1.42",
      "tracking-display": "-0.01em",
      // The two ends of the axis the letters move along, the weights they go between, and the
      // axes that stay put.
      "kinetic-type-widths": widths,
      "kinetic-type-weights": "200 900",
      "kinetic-type-fixed": "normal",
      "kinetic-type-narrow": `${narrow}%`,
      "kinetic-type-wide": `${wide}%`,
      ...more,
    },
  };
};

export const theme: Theme = {
  slug: "kinetic-type",
  name: "Kinetic Type",
  otherNames: ["Swiss", "International Style", "typographic"],
  order: 3,
  mood: "bold",
  kinds: ["events", "media", "portfolios"],
  traits: ["type", "variable font", "light", "poster", "grid", "bold", "flat", "Swiss", "interactive letters"],
  application: "The programme of a festival for type and print",
  turn: 0.3,
  dark: "ink",
  palettes: [
    { id: "signal", name: "Signal red", tone: "light", colours: poster([0.97, 0.004, 100], [0.16, 0.005, 270], [0.57, 0.225, 28]) },
    { id: "cobalt", name: "Cobalt on butter", tone: "light", colours: poster([0.93, 0.085, 95], [0.2, 0.07, 265], [0.47, 0.205, 264]) },
    { id: "clover", name: "Clover on rose", tone: "light", colours: poster([0.9, 0.055, 8], [0.22, 0.06, 165], [0.5, 0.125, 155]) },
    { id: "newsprint", name: "Newsprint teal", tone: "light", colours: poster([0.9, 0.012, 80], [0.19, 0.012, 55], [0.48, 0.09, 215]) },
    {
      id: "night",
      name: "Night shift",
      tone: "dark",
      colours: {
        ...STATUS.dark,
        ground: [0.17, 0.02, 165], surface: [0.21, 0.022, 165], sunken: [0.14, 0.018, 165],
        ink: [0.93, 0.045, 75], "ink-soft": [0.77, 0.04, 80], line: [0.32, 0.025, 165], edge: [0.62, 0.035, 130],
        accent: [0.74, 0.18, 52], shadow: [0, 0, 0, 0], scrim: [0.1, 0.02, 165, 0.72],
      },
    },
  ],
  pairs: [
    pair("flex", "Roboto Flex: width and weight", "Roboto Flex", "Roboto Flex", "sans-serif", "25 151", { "kinetic-type-weights": "200 1000", "kinetic-type-fixed": '"opsz" 144' }, { "Roboto Flex": "opsz,wdth,wght@8..144,25..151,200..1000" }),
    pair("anybody", "Anybody: square and elastic", "Anybody", "Work Sans", "sans-serif", "50 150", { "weight-strong": "600" }, { Anybody: "wdth,wght@50..150,200..900" }),
    pair("serif", "Roboto Serif: width with serifs", "Roboto Serif", "Roboto Serif", "serif", "50 150", { "weight-heading": "700", "tracking-display": "-0.015em" }, { "Roboto Serif": "wdth,wght@50..150,200..900" }),
    pair("georama", "Georama: round and geometric", "Georama", "Instrument Sans", "sans-serif", "62.5 150", { "weight-strong": "600" }, { Georama: "wdth,wght@62.5..150,200..900" }),
    pair("mono", "Inconsolata: one width to four", "Inconsolata", "Inconsolata", "sans-serif", "50 200", { "kinetic-type-weights": "200 900", "leading-body": "1.35" }, { Inconsolata: "wdth,wght@50..200,200..900" }),
  ],
  tokens: {
    "text-display": "clamp(4rem, 11vw, 11rem)",
    "text-title": "clamp(2.5rem, 3.4vw, 3.5rem)",
    "text-heading": "1.375rem",
    "text-lead": "1.25rem",
    "text-body": "1rem",
    "text-small": "0.875rem",
    "radius-control": "0px",
    "radius-card": "0px",
    "radius-large": "0px",
    "radius-pill": "0px",
    "border-width": "1px",
    "space-xs": "4px",
    "space-sm": "8px",
    "space-md": "16px",
    "space-lg": "24px",
    "space-xl": "40px",
    "space-2xl": "72px",
    "space-section": "clamp(96px, 13vw, 208px)",
    "control-height": "48px",
    "layout-width": "1600px",
    "layout-side": "clamp(16px, 2.2vw, 40px)",
    "shadow-control": "none",
    "shadow-raised": "none",
    "shadow-floating": "none",
    "shadow-sunken": "none",
    "shadow-pressed": "none",
    // On a beat, 120 a minute: a press at once, small things one beat, large ones two.
    "duration-press": "120ms",
    "duration-quick": "500ms",
    "duration-move": "1000ms",
    "duration-scene": "2000ms",
    "duration-hold": "4000ms",
    "ease-out": "cubic-bezier(0.34, 0.1, 0.16, 1)",
    "ease-spring": "cubic-bezier(0.66, 0, 0.34, 1)",
    "kinetic-type-gutter": "clamp(12px, 1.2vw, 24px)",
    "kinetic-type-rule": "3px",
    "kinetic-type-hero": "100svh",
    // The wave and the running lines come round in the loop's time, or the preview shows a seam.
    "kinetic-type-wave": "4s",
    "kinetic-type-run": "8s",
  },
  // The measuring run points at the word, presses the second day of the mast, then the first again.
  run: {
    point: "[data-poster] [data-view]:not([data-off]):not([inert]) [data-word]",
    press: ['[data-view]:not([data-off]):not([inert]) [data-to="1"]', '[data-view]:not([data-off]):not([inert]) [data-to="0"]'],
  },
  // The preview turns to the second day and back. A third would leave the second no time to
  // stand whole: a turn takes more than a second.
  loop: { seconds: 8, values: [{ selector: "[data-poster]", attribute: "data-at", to: 1 }] },
};
