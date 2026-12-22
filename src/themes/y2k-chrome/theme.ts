// Y2K Chrome: metal that behaves like a liquid, over pale silver by day and a mirror-black night.
// Drops merge and part, a highlight sweeps the metal, and the reflection takes the visitor's
// accent and follows the pointer. Each tone brings its own metal, the lettering that lies on it,
// and two plastics of the period beside the accent.
import type { BaseTone, Theme } from "../../engine/types";

type Colour = [number, number, number];

/** The mirror from its brightest to its darkest, the lettering on it, and lime and tangerine. */
const metal = (shine: Colour, silver: Colour, shade: Colour) => ({
  "y2k-chrome-shine": shine,
  "y2k-chrome-silver": silver,
  "y2k-chrome-shade": shade,
  "y2k-chrome-on": [0.19, 0.035, 280] as Colour,
  "y2k-chrome-lime": [0.87, 0.2, 128] as Colour,
  "y2k-chrome-tangerine": [0.76, 0.17, 55] as Colour,
});

const onLight = {
  positive: [0.42, 0.11, 155], "positive-soft": [0.93, 0.08, 155],
  caution: [0.44, 0.09, 70], "caution-soft": [0.94, 0.09, 90],
  info: [0.43, 0.15, 260], "info-soft": [0.93, 0.045, 250],
  danger: [0.47, 0.18, 25], "danger-soft": [0.93, 0.04, 20],
  highlight: [1, 0, 0, 0.75],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.85, 0.17, 150], "positive-soft": [0.31, 0.07, 152],
  caution: [0.88, 0.13, 88], "caution-soft": [0.33, 0.065, 80],
  info: [0.84, 0.09, 235], "info-soft": [0.31, 0.085, 258],
  danger: [0.8, 0.13, 22], "danger-soft": [0.31, 0.09, 22],
  highlight: [1, 0, 0, 0.16],
} satisfies Partial<BaseTone["colours"]>;

const pearl: BaseTone = {
  id: "pearl",
  name: "Pearl",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.93, 0.016, 270], surface: [0.99, 0.004, 270], sunken: [0.885, 0.022, 270],
    ink: [0.21, 0.04, 285], "ink-soft": [0.4, 0.045, 285], line: [0.8, 0.028, 270], edge: [0.53, 0.045, 280],
    "series-2": [0.52, 0.14, 135],
    shade: [0.3, 0.06, 280, 0.2], shadow: [0.35, 0.09, 285, 0.45], scrim: [0.3, 0.07, 285, 0.65],
  },
  own: metal([0.99, 0.004, 260], [0.87, 0.02, 260], [0.68, 0.04, 270]),
};

const limewash: BaseTone = {
  id: "limewash",
  name: "Lime wash",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.945, 0.07, 122], surface: [0.99, 0.008, 118], sunken: [0.9, 0.095, 124],
    ink: [0.22, 0.05, 150], "ink-soft": [0.39, 0.06, 148], line: [0.82, 0.07, 128], edge: [0.52, 0.08, 140],
    "series-2": [0.45, 0.17, 295],
    shade: [0.35, 0.08, 135, 0.22], shadow: [0.4, 0.1, 140, 0.4], scrim: [0.28, 0.07, 150, 0.65],
  },
  own: metal([0.995, 0.01, 130], [0.875, 0.028, 165], [0.69, 0.05, 180]),
};

const midnight: BaseTone = {
  id: "midnight",
  name: "Midnight",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.19, 0.055, 285], surface: [0.25, 0.062, 285], sunken: [0.15, 0.045, 285],
    ink: [0.965, 0.012, 270], "ink-soft": [0.83, 0.035, 275], line: [0.38, 0.07, 285], edge: [0.67, 0.06, 280],
    "series-2": [0.86, 0.18, 128],
    shade: [0, 0, 0, 0.45], shadow: [0.06, 0.04, 285, 0.8], scrim: [0.09, 0.04, 285, 0.8],
  },
  own: metal([0.98, 0.01, 260], [0.82, 0.035, 265], [0.62, 0.065, 280]),
};

const gunmetal: BaseTone = {
  id: "gunmetal",
  name: "Gunmetal",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.23, 0.008, 250], surface: [0.29, 0.01, 250], sunken: [0.19, 0.007, 250],
    ink: [0.96, 0.004, 250], "ink-soft": [0.82, 0.01, 250], line: [0.41, 0.012, 250], edge: [0.69, 0.014, 250],
    "series-2": [0.82, 0.15, 60],
    shade: [0, 0, 0, 0.4], shadow: [0.05, 0, 0, 0.75], scrim: [0.1, 0.005, 250, 0.8],
  },
  own: metal([0.975, 0.003, 250], [0.81, 0.008, 250], [0.6, 0.012, 255]),
};

const michroma = '"Michroma", "Michroma Fallback", "Arial", sans-serif';
const varela = '"Varela Round", "Varela Round Fallback", "Segoe UI", sans-serif';
const audiowide = '"Audiowide", "Audiowide Fallback", "Arial", sans-serif';
const nunito = '"Nunito", "Nunito Fallback", "Segoe UI", sans-serif';
const krona = '"Krona One", "Krona One Fallback", "Arial", sans-serif';
const quicksand = '"Quicksand", "Quicksand Fallback", "Segoe UI", sans-serif';

const sizes = { "text-heading": "1.25rem", "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem", "leading-body": "1.6" };

export const theme: Theme = {
  slug: "y2k-chrome",
  order: 15,
  name: "Y2K Chrome",
  otherNames: ["Y2K", "Cybercore", "Liquid chrome", "Millennium"],
  mood: "futuristic",
  traits: ["chrome", "metal", "liquid", "silver", "mirror", "blob", "bubble", "translucent", "gradient", "shiny", "2000s"],
  goodFor: ["marketing", "commerce", "events"],
  summary: "Liquid metal that mirrors your colour, drops that merge, and a shine that sweeps across.",
  accent: [0.66, 0.25, 355],
  baseTones: [pearl, limewash, midnight, gunmetal],
  types: [
    {
      id: "orbit",
      name: "Orbit",
      families: ["Michroma", "Varela Round"],
      tokens: {
        ...sizes,
        "font-display": michroma, "font-body": varela,
        "text-display": "clamp(1.875rem, 5.4vw, 4.5rem)", "text-title": "clamp(1.375rem, 3vw, 2.375rem)",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.2", "tracking-display": "-0.02em",
        "weight-body": "400", "weight-strong": "400",
      },
    },
    {
      id: "airwave",
      name: "Airwave",
      families: ["Audiowide", "Nunito"],
      tokens: {
        ...sizes,
        "font-display": audiowide, "font-body": nunito,
        "text-display": "clamp(2.25rem, 6.6vw, 5.5rem)", "text-title": "clamp(1.625rem, 3.6vw, 2.875rem)",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.1", "tracking-display": "0em",
        "weight-body": "500", "weight-strong": "800",
      },
    },
    {
      id: "crown",
      name: "Crown",
      families: ["Krona One", "Quicksand"],
      tokens: {
        ...sizes,
        "font-display": krona, "font-body": quicksand,
        "text-display": "clamp(1.875rem, 5.6vw, 4.75rem)", "text-title": "clamp(1.375rem, 3.2vw, 2.5rem)",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.18", "tracking-display": "-0.03em",
        "weight-body": "500", "weight-strong": "700",
      },
    },
  ],
  corners: [
    { id: "bubble", name: "Bubble", tokens: { "radius-control": "62rem", "radius-card": "2rem", "radius-large": "3.5rem", "radius-pill": "62rem" } },
    { id: "pebble", name: "Pebble", tokens: { "radius-control": "0.875rem", "radius-card": "1.25rem", "radius-large": "2rem", "radius-pill": "62rem" } },
    { id: "milled", name: "Milled", tokens: { "radius-control": "0.25rem", "radius-card": "0.5rem", "radius-large": "0.875rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "float", name: "Afloat", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.5rem", "space-2xl": "4rem", "space-section": "clamp(4rem, 9vw, 8rem)", "control-height": "3rem" } },
    { id: "drift", name: "Adrift", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2rem", "space-xl": "3.5rem", "space-2xl": "5.5rem", "space-section": "clamp(5.5rem, 12vw, 11rem)", "control-height": "3.375rem" } },
    { id: "cluster", name: "Clustered", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.125rem", "space-xl": "1.75rem", "space-2xl": "2.75rem", "space-section": "clamp(2.75rem, 5.5vw, 5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "mercury", name: "Mercury", tokens: { "duration-press": "120ms", "duration-quick": "240ms", "duration-move": "700ms", "duration-scene": "1300ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)", "ease-spring": "cubic-bezier(0.34, 1.4, 0.5, 1)" } },
    { id: "fizz", name: "Fizz", tokens: { "duration-press": "70ms", "duration-quick": "140ms", "duration-move": "380ms", "duration-scene": "700ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 2.2, 0.4, 1)" } },
    { id: "syrup", name: "Syrup", tokens: { "duration-press": "200ms", "duration-quick": "420ms", "duration-move": "1200ms", "duration-scene": "2200ms", "duration-hold": "3400ms", "ease-out": "cubic-bezier(0.45, 0, 0.2, 1)", "ease-spring": "cubic-bezier(0.45, 1.15, 0.5, 1)" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "74rem",
    "layout-side": "15rem",
    "shadow-control": "inset 0 1px 0 0 var(--color-highlight), 0 8px 18px -10px var(--color-shadow)",
    "shadow-raised": "inset 0 1px 0 0 var(--color-highlight), 0 22px 44px -28px var(--color-shadow)",
    "shadow-floating": "inset 0 1px 0 0 var(--color-highlight), 0 34px 70px -26px var(--color-shadow)",
    "shadow-sunken": "inset 0 3px 9px -2px var(--color-shade)",
    "shadow-pressed": "inset 0 2px 7px 0 var(--color-shade)",
  },
  locks: {},
};
