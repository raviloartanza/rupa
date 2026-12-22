// Art Deco: a night at the top of a tower. Strict symmetry, stepped frames, tall openings, and
// fans of lacquer that open from the middle. Gold is kept for the rim, the figures, and the one
// action; the rest is deep colour, so that no screen is gold lines on black by the metre.
import type { BaseTone, Theme } from "../../engine/types";

const onLacquer = {
  positive: [0.87, 0.11, 158], "positive-soft": [0.34, 0.06, 160],
  caution: [0.88, 0.1, 80], "caution-soft": [0.36, 0.055, 75],
  info: [0.87, 0.055, 215], "info-soft": [0.35, 0.05, 225],
  danger: [0.83, 0.095, 30], "danger-soft": [0.34, 0.075, 28],
  highlight: [1, 0, 0, 0.08],
} satisfies Partial<BaseTone["colours"]>;

const onIvory = {
  positive: [0.42, 0.09, 160], "positive-soft": [0.91, 0.05, 162],
  caution: [0.44, 0.09, 68], "caution-soft": [0.91, 0.07, 85],
  info: [0.42, 0.09, 240], "info-soft": [0.91, 0.04, 230],
  danger: [0.44, 0.16, 28], "danger-soft": [0.91, 0.045, 28],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

type Colour = [number, number, number];
/** The two lacquers a fan is painted in, the plated metal, and the stone of the tower. */
const lacquers = (step: Colour, jade: Colour, chrome: Colour, tower: Colour) => ({
  "art-deco-step": step,
  "art-deco-jade": jade,
  "art-deco-chrome": chrome,
  "art-deco-tower": tower,
});

const emerald: BaseTone = {
  id: "emerald",
  name: "Emerald lacquer",
  tone: "dark",
  colours: {
    ...onLacquer,
    ground: [0.25, 0.042, 168], surface: [0.285, 0.046, 168], sunken: [0.215, 0.038, 168],
    ink: [0.955, 0.022, 92], "ink-soft": [0.84, 0.035, 100], line: [0.45, 0.055, 160], edge: [0.69, 0.075, 90],
    "series-2": [0.72, 0.105, 172],
    shade: [0.06, 0.02, 168, 0.4], shadow: [0.06, 0.02, 168, 0.65], scrim: [0.11, 0.022, 168, 0.82],
  },
  own: lacquers([0.325, 0.058, 168], [0.415, 0.076, 170], [0.86, 0.012, 220], [0.5, 0.085, 170]),
};

const black: BaseTone = {
  id: "black",
  name: "Black lacquer",
  tone: "dark",
  colours: {
    ...onLacquer,
    ground: [0.175, 0.006, 70], surface: [0.215, 0.009, 70], sunken: [0.14, 0.005, 70],
    ink: [0.95, 0.022, 90], "ink-soft": [0.8, 0.03, 88], line: [0.36, 0.028, 80], edge: [0.64, 0.07, 85],
    "series-2": [0.68, 0.105, 170],
    shade: [0, 0, 0, 0.45], shadow: [0, 0, 0, 0.7], scrim: [0.08, 0.004, 70, 0.84],
  },
  own: lacquers([0.265, 0.014, 70], [0.36, 0.066, 170], [0.84, 0.008, 230], [0.36, 0.012, 70]),
};

const ivory: BaseTone = {
  id: "ivory",
  name: "Ivory",
  tone: "light",
  colours: {
    ...onIvory,
    ground: [0.955, 0.022, 90], surface: [0.98, 0.014, 92], sunken: [0.925, 0.03, 88],
    ink: [0.27, 0.045, 170], "ink-soft": [0.43, 0.045, 170], line: [0.83, 0.045, 85], edge: [0.52, 0.085, 78],
    "series-2": [0.45, 0.09, 170],
    shade: [0.4, 0.05, 80, 0.16], shadow: [0.3, 0.05, 80, 0.3], scrim: [0.22, 0.04, 170, 0.6],
  },
  own: lacquers([0.895, 0.042, 90], [0.83, 0.065, 170], [0.52, 0.015, 230], [0.5, 0.075, 170]),
};

const nile: BaseTone = {
  id: "nile",
  name: "Eau de Nil",
  tone: "light",
  colours: {
    ...onIvory,
    ground: [0.925, 0.032, 170], surface: [0.962, 0.02, 170], sunken: [0.892, 0.042, 170],
    ink: [0.25, 0.05, 195], "ink-soft": [0.4, 0.055, 192], line: [0.8, 0.048, 172], edge: [0.49, 0.08, 72],
    "series-2": [0.47, 0.12, 30],
    positive: [0.4, 0.095, 150],
    shade: [0.35, 0.06, 180, 0.18], shadow: [0.3, 0.06, 185, 0.3], scrim: [0.22, 0.05, 190, 0.6],
  },
  own: lacquers([0.865, 0.056, 170], [0.78, 0.082, 170], [0.5, 0.02, 230], [0.47, 0.085, 190]),
};

const josefin = '"Josefin Sans", "Josefin Sans Fallback", "Century Gothic", sans-serif';
const limelight = '"Limelight", "Limelight Fallback", serif';
const poiret = '"Poiret One", "Poiret One Fallback", "Century Gothic", sans-serif';
// Tables and small print are set in a plain face: the display faces are for titles only.
const plain = '"Figtree", "Figtree Fallback", "Segoe UI", sans-serif';

const sizes = {
  "font-body": josefin, "art-deco-font-table": plain,
  "text-heading": "1.25rem", "text-lead": "1.25rem", "text-body": "1.0625rem", "text-small": "0.9375rem",
  "leading-display": "1.12", "leading-body": "1.6", "weight-body": "400", "weight-strong": "600",
};

export const theme: Theme = {
  slug: "art-deco",
  order: 8,
  name: "Art Deco",
  otherNames: ["Deco", "Style Moderne", "Jazz Age", "Streamline Moderne"],
  mood: "refined",
  traits: ["symmetry", "gold", "lacquer", "fan", "sunburst", "stepped", "geometric", "1920s", "luxury", "evening"],
  goodFor: ["marketing", "product", "portfolio"],
  summary: "An entrance at night: strict symmetry, stepped frames, lift doors, and fans that open from the middle.",
  accent: [0.8, 0.105, 85],
  baseTones: [emerald, black, ivory, nile],
  types: [
    {
      id: "marquee",
      name: "Marquee",
      families: ["Limelight", "Josefin Sans"],
      tokens: {
        ...sizes,
        "font-display": limelight,
        "text-display": "clamp(2.5rem, 7.6vw, 6.25rem)", "text-title": "clamp(1.75rem, 3.4vw, 2.75rem)",
        "weight-display": "400", "weight-heading": "400", "tracking-display": "0.03em",
      },
    },
    {
      id: "salon",
      name: "Salon",
      families: ["Poiret One", "Josefin Sans"],
      tokens: {
        ...sizes,
        "font-display": poiret,
        "text-display": "clamp(3rem, 9vw, 7.5rem)", "text-title": "clamp(2rem, 4.2vw, 3.25rem)",
        "weight-display": "400", "weight-heading": "400", "tracking-display": "0.06em",
      },
    },
    {
      id: "streamline",
      name: "Streamline",
      families: ["Josefin Sans"],
      tokens: {
        ...sizes,
        "font-display": josefin,
        "text-display": "clamp(2.5rem, 7.4vw, 5.75rem)", "text-title": "clamp(1.75rem, 3.2vw, 2.625rem)",
        "weight-display": "300", "weight-heading": "300", "tracking-display": "0.14em",
      },
    },
  ],
  corners: [
    { id: "cut", name: "Stepped", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "62rem" } },
    { id: "arch", name: "Arched", tokens: { "radius-control": "62rem", "radius-card": "1.5rem", "radius-large": "10rem", "radius-pill": "62rem" } },
    { id: "bakelite", name: "Bakelite", tokens: { "radius-control": "0.5rem", "radius-card": "0.875rem", "radius-large": "1.5rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "salon", name: "Salon", tokens: { "space-xs": "0.375rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.75rem", "space-xl": "3rem", "space-2xl": "4.5rem", "space-section": "clamp(4rem, 9vw, 7.5rem)", "control-height": "3rem" } },
    { id: "ballroom", name: "Ballroom", tokens: { "space-xs": "0.5rem", "space-sm": "0.875rem", "space-md": "1.375rem", "space-lg": "2.25rem", "space-xl": "4rem", "space-2xl": "6rem", "space-section": "clamp(5.5rem, 12vw, 10rem)", "control-height": "3.375rem" } },
    { id: "booth", name: "Booth", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.25rem", "space-xl": "2rem", "space-2xl": "3rem", "space-section": "clamp(2.75rem, 6vw, 4.5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "curtain", name: "Curtain", tokens: { "duration-press": "110ms", "duration-quick": "260ms", "duration-move": "600ms", "duration-scene": "1600ms", "duration-hold": "2800ms", "ease-out": "cubic-bezier(0.7, 0, 0.15, 1)", "ease-spring": "cubic-bezier(0.34, 1.3, 0.5, 1)" } },
    { id: "foxtrot", name: "Foxtrot", tokens: { "duration-press": "80ms", "duration-quick": "150ms", "duration-move": "360ms", "duration-scene": "900ms", "duration-hold": "1800ms", "ease-out": "cubic-bezier(0.3, 0.9, 0.3, 1)", "ease-spring": "cubic-bezier(0.3, 1.5, 0.4, 1)" } },
    { id: "waltz", name: "Waltz", tokens: { "duration-press": "140ms", "duration-quick": "380ms", "duration-move": "900ms", "duration-scene": "2600ms", "duration-hold": "3600ms", "ease-out": "cubic-bezier(0.45, 0, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.15, 0.4, 1)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "72rem",
    "layout-side": "14rem",
    "shadow-control": "0 0 0 0 transparent",
    "shadow-raised": "0 0 0 var(--border-width) var(--color-line)",
    "shadow-floating": "0 1.5rem 3.5rem -1rem var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 6px var(--color-shade)",
    "shadow-pressed": "inset 0 3px 8px var(--color-shade)",
  },
  locks: {},
};
