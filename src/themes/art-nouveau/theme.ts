// Art Nouveau: the grown line. One whiplash curve runs through the page and flowers where the
// visitor is; it edges the navigation, frames the pictures, and draws the chart. Corners are
// asymmetric like leaves, colours are muted, and tables and forms stay straight and plain.
import type { BaseTone, Theme } from "../../engine/types";

type Colour = [number, number, number];

/** A white flower is cream by day and by night. */
const cream: Colour = [0.955, 0.035, 98];

/** The colour of the stem, of the petals, and of the heart of a flower. */
const garden = (stem: Colour, petal: Colour, heart: Colour) => ({ "art-nouveau-stem": stem, "art-nouveau-petal": petal, "art-nouveau-heart": heart, "art-nouveau-cream": cream });

const onLight = {
  positive: [0.43, 0.09, 150], "positive-soft": [0.9, 0.06, 145],
  caution: [0.44, 0.09, 66], "caution-soft": [0.9, 0.08, 85],
  info: [0.42, 0.09, 235], "info-soft": [0.9, 0.04, 228],
  danger: [0.45, 0.16, 28], "danger-soft": [0.9, 0.05, 30],
  highlight: [1, 0, 0, 0.55],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.85, 0.11, 145], "positive-soft": [0.34, 0.06, 148],
  caution: [0.87, 0.11, 82], "caution-soft": [0.36, 0.06, 75],
  info: [0.85, 0.07, 225], "info-soft": [0.35, 0.06, 235],
  danger: [0.82, 0.1, 30], "danger-soft": [0.34, 0.08, 28],
  highlight: [1, 0, 0, 0.1],
} satisfies Partial<BaseTone["colours"]>;

const absinthe: BaseTone = {
  id: "absinthe",
  name: "Absinthe",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.925, 0.038, 118], surface: [0.972, 0.02, 100], sunken: [0.89, 0.048, 120],
    ink: [0.27, 0.045, 130], "ink-soft": [0.41, 0.055, 128], line: [0.6, 0.065, 122], edge: [0.47, 0.072, 124],
    "series-2": [0.47, 0.12, 350],
    shade: [0.35, 0.05, 130, 0.14], shadow: [0.3, 0.05, 130, 0.22], scrim: [0.22, 0.04, 130, 0.68],
  },
  own: garden([0.48, 0.095, 126], [0.52, 0.13, 348], [0.76, 0.13, 80]),
};

const ochre: BaseTone = {
  id: "ochre",
  name: "Ochre paper",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.915, 0.05, 84], surface: [0.968, 0.027, 88], sunken: [0.875, 0.064, 80],
    ink: [0.28, 0.05, 45], "ink-soft": [0.41, 0.06, 50], line: [0.6, 0.085, 64], edge: [0.47, 0.085, 55],
    "series-2": [0.45, 0.09, 150],
    shade: [0.35, 0.07, 55, 0.14], shadow: [0.32, 0.07, 50, 0.22], scrim: [0.24, 0.04, 45, 0.68],
  },
  own: garden([0.46, 0.08, 138], [0.53, 0.15, 33], [0.75, 0.14, 84]),
};

const plum: BaseTone = {
  id: "plum",
  name: "Plum dusk",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.22, 0.055, 340], surface: [0.268, 0.062, 340], sunken: [0.18, 0.046, 340],
    ink: [0.945, 0.028, 85], "ink-soft": [0.82, 0.045, 62], line: [0.5, 0.075, 345], edge: [0.7, 0.07, 62],
    "series-2": [0.8, 0.11, 130],
    shade: [0, 0, 0, 0.35], shadow: [0.08, 0.03, 340, 0.6], scrim: [0.1, 0.03, 340, 0.8],
  },
  own: garden([0.69, 0.095, 125], [0.76, 0.12, 356], [0.83, 0.13, 82]),
};

const peacock: BaseTone = {
  id: "peacock",
  name: "Peacock night",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.232, 0.045, 212], surface: [0.278, 0.05, 210], sunken: [0.19, 0.038, 214],
    ink: [0.945, 0.025, 95], "ink-soft": [0.83, 0.042, 190], line: [0.5, 0.062, 200], edge: [0.72, 0.075, 178],
    "series-2": [0.79, 0.13, 55],
    shade: [0, 0, 0, 0.35], shadow: [0.08, 0.03, 215, 0.6], scrim: [0.11, 0.03, 215, 0.8],
  },
  own: garden([0.7, 0.1, 162], [0.8, 0.1, 40], [0.86, 0.13, 92]),
};

const federant = '"Federant", "Federant Fallback", "Palatino Linotype", serif';
const alegreya = '"Alegreya", "Alegreya Fallback", Georgia, serif';
const amarante = '"Amarante", "Amarante Fallback", "Palatino Linotype", serif';
const sans = '"Alegreya Sans", "Alegreya Sans Fallback", "Segoe UI", sans-serif';
const swash = '"Berkshire Swash", "Berkshire Swash Fallback", cursive';
const karla = '"Karla", "Karla Fallback", "Segoe UI", sans-serif';

const sizes = {
  "text-heading": "1.625rem", "text-lead": "1.3125rem", "text-body": "1.0625rem", "text-small": "0.9375rem",
  "leading-body": "1.6", "weight-body": "400", "weight-strong": "700",
  "weight-display": "400", "weight-heading": "400", "leading-display": "1.08",
};

export const theme: Theme = {
  slug: "art-nouveau",
  order: 10,
  name: "Art Nouveau",
  otherNames: ["Jugendstil", "Sezessionstil", "Stile Liberty"],
  mood: "refined",
  traits: ["curve", "whiplash", "floral", "botanical", "organic", "flowing", "vine", "leaf", "vintage", "asymmetry"],
  goodFor: ["marketing", "portfolio", "commerce", "events"],
  summary: "One living line that grows down the page and flowers where you are.",
  accent: [0.64, 0.13, 62],
  baseTones: [absinthe, ochre, plum, peacock],
  types: [
    {
      id: "tendril",
      name: "Tendril",
      families: ["Amarante", "Alegreya Sans"],
      tokens: {
        ...sizes,
        "font-display": amarante, "font-body": sans,
        "text-display": "clamp(2.875rem, 7vw, 6.5rem)", "text-title": "clamp(2.125rem, 4.2vw, 3.5rem)",
        "text-body": "1.125rem", "tracking-display": "0em",
      },
    },
    {
      id: "flourish",
      name: "Flourish",
      families: ["Berkshire Swash", "Karla"],
      tokens: {
        ...sizes,
        "font-display": swash, "font-body": karla,
        "text-display": "clamp(2.75rem, 6.4vw, 5.75rem)", "text-title": "clamp(2rem, 3.8vw, 3rem)",
        "text-body": "1rem", "tracking-display": "-0.005em",
      },
    },
    {
      id: "poster",
      name: "Poster",
      families: ["Federant", "Alegreya"],
      tokens: {
        ...sizes,
        "font-display": federant, "font-body": alegreya,
        "text-display": "clamp(2.75rem, 6.6vw, 6rem)", "text-title": "clamp(2rem, 4vw, 3.25rem)",
        "text-body": "1.125rem", "tracking-display": "0.005em",
      },
    },
  ],
  corners: [
    { id: "leaf", name: "Leaf", tokens: { "radius-control": "0.25rem", "radius-card": "2.5rem", "radius-large": "6rem", "radius-pill": "62rem" } },
    { id: "petal", name: "Petal", tokens: { "radius-control": "1rem", "radius-card": "1.75rem", "radius-large": "3rem", "radius-pill": "62rem" } },
    { id: "stem", name: "Stem", tokens: { "radius-control": "0.125rem", "radius-card": "0.5rem", "radius-large": "1.5rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "meadow", name: "Meadow", tokens: { "space-xs": "0.375rem", "space-sm": "0.625rem", "space-md": "1.125rem", "space-lg": "1.875rem", "space-xl": "3.25rem", "space-2xl": "5rem", "space-section": "clamp(5rem, 11vw, 9.5rem)", "control-height": "3rem" } },
    { id: "glasshouse", name: "Glasshouse", tokens: { "space-xs": "0.5rem", "space-sm": "0.875rem", "space-md": "1.5rem", "space-lg": "2.5rem", "space-xl": "4.5rem", "space-2xl": "7rem", "space-section": "clamp(6.5rem, 14vw, 12.5rem)", "control-height": "3.375rem" } },
    { id: "herbarium", name: "Herbarium", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.875rem", "space-lg": "1.375rem", "space-xl": "2.25rem", "space-2xl": "3.5rem", "space-section": "clamp(3.5rem, 7vw, 6rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "unfurl", name: "Unfurl", tokens: { "duration-press": "120ms", "duration-quick": "240ms", "duration-move": "700ms", "duration-scene": "1800ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.22, 0.7, 0.16, 1)", "ease-spring": "cubic-bezier(0.3, 1.35, 0.4, 1)" } },
    { id: "sway", name: "Sway", tokens: { "duration-press": "140ms", "duration-quick": "320ms", "duration-move": "1000ms", "duration-scene": "2600ms", "duration-hold": "3000ms", "ease-out": "cubic-bezier(0.34, 0.9, 0.3, 1)", "ease-spring": "cubic-bezier(0.32, 1.7, 0.38, 0.92)" } },
    { id: "breeze", name: "Breeze", tokens: { "duration-press": "80ms", "duration-quick": "160ms", "duration-move": "420ms", "duration-scene": "1000ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.2, 0.8, 0.2, 1)", "ease-spring": "cubic-bezier(0.34, 1.45, 0.5, 1)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "76rem",
    "layout-side": "16rem",
    // How heavy the growing line is drawn.
    "art-nouveau-line": "0.1875rem",
    "shadow-control": "0 0 0 0 transparent",
    "shadow-raised": "0 1.25rem 2.5rem -1.5rem var(--color-shadow)",
    "shadow-floating": "0 2rem 4rem -1.25rem var(--color-shadow)",
    "shadow-sunken": "inset 0 0.25rem 0.75rem var(--color-shade)",
    "shadow-pressed": "inset 0 0.125rem 0.5rem var(--color-shade)",
  },
  locks: {},
};
