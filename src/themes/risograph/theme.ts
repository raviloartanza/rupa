// Risograph: two transparent inks on uncoated paper. One drum prints after the other, they sit a
// hair out of register, and where they overlap a third colour appears. The visitor's accent is the
// first ink; each tone brings the second ink as the second chart series, and says whether inks
// multiply (on light paper) or screen (on black card).
import type { BaseTone, Theme } from "../../engine/types";

const onPaper = {
  positive: [0.38, 0.1, 155], "positive-soft": [0.9, 0.09, 155],
  caution: [0.39, 0.09, 60], "caution-soft": [0.9, 0.11, 85],
  info: [0.4, 0.13, 262], "info-soft": [0.9, 0.05, 250],
  danger: [0.43, 0.17, 27], "danger-soft": [0.9, 0.06, 25],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

/** How the second ink meets the first. */
const inks = (blend: "multiply" | "screen") => ({ "risograph-blend": blend });

const uncoated: BaseTone = {
  id: "uncoated",
  name: "Uncoated white",
  tone: "light",
  colours: {
    ...onPaper,
    ground: [0.956, 0.014, 86], surface: [0.978, 0.01, 86], sunken: [0.926, 0.02, 84],
    ink: [0.25, 0.06, 282], "ink-soft": [0.43, 0.055, 282], line: [0.82, 0.03, 80], edge: [0.5, 0.05, 282],
    "series-2": [0.467, 0.134, 264],
    shade: [0.3, 0.06, 282, 0.14], shadow: [0.3, 0.06, 282, 0.3], scrim: [0.25, 0.06, 282, 0.66],
  },
  own: inks("multiply"),
};

const sunflower: BaseTone = {
  id: "sunflower",
  name: "Sunflower stock",
  tone: "light",
  colours: {
    ...onPaper,
    ground: [0.908, 0.12, 93], surface: [0.935, 0.095, 94], sunken: [0.874, 0.134, 91],
    ink: [0.24, 0.05, 215], "ink-soft": [0.39, 0.06, 215], line: [0.77, 0.11, 90], edge: [0.47, 0.06, 215],
    "series-2": [0.43, 0.085, 205],
    positive: [0.36, 0.09, 155], danger: [0.42, 0.17, 27],
    shade: [0.35, 0.08, 80, 0.16], shadow: [0.35, 0.08, 80, 0.3], scrim: [0.25, 0.05, 215, 0.66],
  },
  own: inks("multiply"),
};

const kraft: BaseTone = {
  id: "kraft",
  name: "Kraft board",
  tone: "light",
  colours: {
    ...onPaper,
    ground: [0.8, 0.062, 72], surface: [0.84, 0.055, 74], sunken: [0.765, 0.066, 70],
    ink: [0.19, 0.03, 50], "ink-soft": [0.3, 0.04, 52], line: [0.68, 0.06, 68], edge: [0.38, 0.045, 55],
    "series-2": [0.34, 0.075, 160],
    positive: [0.3, 0.08, 155], caution: [0.31, 0.07, 60], info: [0.31, 0.1, 262], danger: [0.34, 0.14, 27],
    shade: [0.3, 0.05, 55, 0.18], shadow: [0.25, 0.04, 55, 0.35], scrim: [0.2, 0.03, 55, 0.66],
  },
  own: inks("multiply"),
};

// Black card takes white ink, and two inks laid over one another screen into a lighter third.
const card: BaseTone = {
  id: "card",
  name: "Black card",
  tone: "dark",
  colours: {
    ground: [0.19, 0.014, 282], surface: [0.225, 0.017, 282], sunken: [0.16, 0.012, 282],
    ink: [0.95, 0.018, 90], "ink-soft": [0.8, 0.025, 90], line: [0.36, 0.022, 282], edge: [0.66, 0.025, 90],
    positive: [0.84, 0.17, 145], "positive-soft": [0.31, 0.07, 150],
    caution: [0.87, 0.14, 88], "caution-soft": [0.34, 0.07, 75],
    info: [0.84, 0.08, 240], "info-soft": [0.32, 0.08, 258],
    danger: [0.82, 0.11, 28], "danger-soft": [0.31, 0.09, 25],
    "series-2": [0.77, 0.19, 143],
    shade: [0, 0, 0, 0.3], highlight: [1, 0, 0, 0.12], shadow: [0, 0, 0, 0.55], scrim: [0.1, 0.01, 282, 0.76],
  },
  own: inks("screen"),
};

const work = '"Work Sans", "Work Sans Fallback", "Segoe UI", sans-serif';
const grotesk = '"Bricolage Grotesque", "Bricolage Grotesque Fallback", "Arial", sans-serif';
const condensed = '"Oswald", "Oswald Fallback", "Arial Narrow", sans-serif';
const serif = '"Young Serif", "Young Serif Fallback", Georgia, serif';

const sizes = { "leading-body": "1.55", "weight-body": "400", "weight-strong": "600", "font-body": work };

export const theme: Theme = {
  slug: "risograph",
  order: 11,
  name: "Risograph",
  otherNames: ["Riso", "Duotone print", "Screen print", "Two-colour print", "Zine"],
  mood: "bold",
  traits: ["print", "paper", "ink", "poster", "overprint", "halftone", "two colour", "grain", "zine", "offset"],
  goodFor: ["events", "marketing", "portfolio"],
  summary: "Two inks on uncoated paper: drums print one after the other, slip, and overprint into a third.",
  accent: [0.703, 0.188, 26.1],
  baseTones: [uncoated, sunflower, kraft, card],
  types: [
    {
      id: "poster",
      name: "Poster grotesque",
      families: ["Bricolage Grotesque", "Work Sans"],
      tokens: {
        ...sizes,
        "font-display": grotesk,
        "text-display": "clamp(3rem, 8.2vw, 7.75rem)", "text-title": "clamp(2rem, 4.4vw, 3.75rem)", "text-heading": "1.375rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "800", "weight-heading": "700", "leading-display": "0.94", "tracking-display": "-0.025em",
      },
    },
    {
      id: "bill",
      name: "Condensed bill",
      families: ["Oswald", "Work Sans"],
      tokens: {
        ...sizes,
        "font-display": condensed,
        "text-display": "clamp(3.5rem, 10vw, 9.5rem)", "text-title": "clamp(2.375rem, 5.2vw, 4.5rem)", "text-heading": "1.625rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "700", "weight-heading": "600", "leading-display": "1.02", "tracking-display": "0.005em",
      },
    },
    {
      id: "almanac",
      name: "Almanac serif",
      families: ["Young Serif", "Work Sans"],
      tokens: {
        ...sizes,
        "font-display": serif,
        "text-display": "clamp(2.5rem, 6.6vw, 6.25rem)", "text-title": "clamp(1.875rem, 3.6vw, 3rem)", "text-heading": "1.3125rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.02", "tracking-display": "-0.01em",
      },
    },
  ],
  corners: [
    { id: "trimmed", name: "Guillotined", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "62rem" } },
    { id: "die", name: "Die cut", tokens: { "radius-control": "0.5rem", "radius-card": "0.875rem", "radius-large": "1.5rem", "radius-pill": "62rem" } },
    { id: "punched", name: "Punched round", tokens: { "radius-control": "1.5rem", "radius-card": "1.75rem", "radius-large": "3rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "poster", name: "Poster", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.75rem", "space-xl": "3rem", "space-2xl": "4.5rem", "space-section": "clamp(4.5rem, 10vw, 8rem)", "control-height": "3rem" } },
    { id: "zine", name: "Zine", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.25rem", "space-xl": "2rem", "space-2xl": "3rem", "space-section": "clamp(3rem, 6vw, 4.5rem)", "control-height": "2.75rem" } },
    { id: "billboard", name: "Billboard", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2.25rem", "space-xl": "4rem", "space-2xl": "6rem", "space-section": "clamp(6rem, 14vw, 12rem)", "control-height": "3.25rem" } },
  ],
  motions: [
    { id: "drum", name: "Drum", tokens: { "duration-press": "90ms", "duration-quick": "200ms", "duration-move": "520ms", "duration-scene": "1100ms", "duration-hold": "2600ms", "ease-out": "cubic-bezier(0.2, 0.7, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.6, 0.45, 1)" } },
    { id: "crank", name: "Hand-cranked", tokens: { "duration-press": "140ms", "duration-quick": "320ms", "duration-move": "820ms", "duration-scene": "1900ms", "duration-hold": "3400ms", "ease-out": "cubic-bezier(0.55, 0.1, 0.35, 1)", "ease-spring": "cubic-bezier(0.34, 1.3, 0.5, 1)" } },
    { id: "express", name: "Express run", tokens: { "duration-press": "60ms", "duration-quick": "120ms", "duration-move": "260ms", "duration-scene": "600ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.1, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.9, 0.4, 1)" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "78rem",
    "layout-side": "15rem",
    // How far the second drum lands from the first.
    "risograph-slip": "0.25rem",
    // A print is flat: no shadow but a layer of the second ink that has slipped out from under.
    "shadow-control": "0 0 0 0 transparent",
    "shadow-raised": "0 0 0 0 transparent",
    "shadow-floating": "0.5rem 0.5rem 0 0 var(--color-series-2)",
    "shadow-sunken": "inset 0 0 0 var(--border-width) var(--color-edge)",
    "shadow-pressed": "inset 0 0 0 var(--border-width) var(--color-ink)",
  },
  locks: {},
};
