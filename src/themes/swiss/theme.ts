// Swiss: flat ink on a modular grid, one sans-serif in jumps of size, one colour with a job,
// and nothing that leaves its field except along the grid's two axes.
import type { BaseTone, Theme } from "../../engine/types";

const onLight = {
  positive: [0.44, 0.11, 152], "positive-soft": [0.93, 0.055, 152],
  caution: [0.46, 0.1, 68], "caution-soft": [0.93, 0.085, 88],
  info: [0.44, 0.14, 255], "info-soft": [0.93, 0.04, 250],
  danger: [0.47, 0.2, 27], "danger-soft": [0.93, 0.045, 24],
} satisfies Partial<BaseTone["colours"]>;

const white: BaseTone = {
  id: "white",
  name: "White",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.995, 0, 0], surface: [0.955, 0, 0], sunken: [0.975, 0, 0],
    ink: [0.17, 0, 0], "ink-soft": [0.45, 0, 0], line: [0.86, 0, 0], edge: [0.55, 0, 0],
    "series-2": [0.17, 0, 0],
    highlight: [1, 0, 0], shade: [0.55, 0, 0], shadow: [0.2, 0, 0, 0.2], scrim: [0.2, 0, 0, 0.6],
  },
};

const concrete: BaseTone = {
  id: "concrete",
  name: "Concrete",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.9, 0.004, 95], surface: [0.865, 0.005, 95], sunken: [0.93, 0.003, 95],
    ink: [0.17, 0, 0], "ink-soft": [0.39, 0.005, 95], line: [0.77, 0.006, 95], edge: [0.48, 0.008, 95],
    "series-2": [0.17, 0, 0],
    highlight: [1, 0, 0], shade: [0.5, 0.005, 95], shadow: [0.2, 0, 0, 0.2], scrim: [0.2, 0, 0, 0.6],
  },
};

const signal: BaseTone = {
  id: "signal",
  name: "Signal yellow",
  tone: "light",
  colours: {
    positive: [0.38, 0.1, 152], "positive-soft": [0.93, 0.06, 152],
    caution: [0.4, 0.09, 62], "caution-soft": [0.95, 0.05, 90],
    info: [0.38, 0.14, 258], "info-soft": [0.93, 0.04, 250],
    danger: [0.42, 0.18, 27], "danger-soft": [0.93, 0.045, 30],
    ground: [0.885, 0.168, 94], surface: [0.845, 0.165, 90], sunken: [0.93, 0.125, 96],
    ink: [0.17, 0.01, 90], "ink-soft": [0.37, 0.05, 80], line: [0.72, 0.14, 88], edge: [0.45, 0.085, 85],
    "series-2": [0.17, 0.01, 90],
    highlight: [1, 0, 0], shade: [0.55, 0.12, 85], shadow: [0.2, 0.02, 90, 0.25], scrim: [0.2, 0.02, 90, 0.6],
  },
};

const black: BaseTone = {
  id: "black",
  name: "Black",
  tone: "dark",
  colours: {
    positive: [0.8, 0.15, 152], "positive-soft": [0.28, 0.065, 152],
    caution: [0.84, 0.14, 82], "caution-soft": [0.3, 0.065, 78],
    info: [0.8, 0.1, 245], "info-soft": [0.29, 0.065, 252],
    danger: [0.74, 0.16, 25], "danger-soft": [0.28, 0.085, 25],
    ground: [0.145, 0, 0], surface: [0.205, 0, 0], sunken: [0.115, 0, 0],
    ink: [0.96, 0, 0], "ink-soft": [0.74, 0, 0], line: [0.32, 0, 0], edge: [0.6, 0, 0],
    "series-2": [0.96, 0, 0],
    highlight: [0.96, 0, 0], shade: [0.06, 0, 0], shadow: [0, 0, 0, 0.8], scrim: [0.04, 0, 0, 0.75],
  },
};

const hanken = '"Hanken Grotesk", "Hanken Grotesk Fallback", "Helvetica Neue", Arial, sans-serif';
const inter = '"Inter", "Inter Fallback", "Helvetica Neue", Arial, sans-serif';
const work = '"Work Sans", "Work Sans Fallback", "Helvetica Neue", Arial, sans-serif';

/** A poster's jumps: small text stays small, and the headline is many times its size. */
const sizes = {
  "text-lead": "1.25rem", "text-body": "0.9375rem", "text-small": "0.8125rem", "text-heading": "1.25rem",
  "text-title": "clamp(2rem, 4vw, 3.5rem)",
  "weight-body": "400", "weight-strong": "700", "leading-body": "1.45", "leading-display": "0.92",
};

export const theme: Theme = {
  slug: "swiss",
  order: 4,
  name: "Swiss",
  otherNames: ["International Typographic Style", "Swiss Style", "Grid", "Modernist"],
  mood: "calm",
  traits: ["grid", "modular", "sans-serif", "asymmetry", "poster", "geometric", "flat", "red", "typography"],
  goodFor: ["marketing", "events", "portfolio"],
  summary: "A modular grid that shows itself when you act.",
  accent: [0.57, 0.22, 28],
  baseTones: [white, concrete, signal, black],
  types: [
    {
      id: "grotesk",
      name: "Grotesk",
      families: ["Hanken Grotesk", "Inter"],
      tokens: { ...sizes, "font-display": hanken, "font-body": inter, "text-display": "clamp(3.5rem, 12vw, 11rem)", "weight-display": "800", "weight-heading": "700", "tracking-display": "-0.035em" },
    },
    {
      id: "neutral",
      name: "Neutral",
      families: ["Inter"],
      tokens: { ...sizes, "font-display": inter, "font-body": inter, "text-display": "clamp(3.25rem, 11.2vw, 10.5rem)", "weight-display": "800", "weight-heading": "600", "tracking-display": "-0.04em" },
    },
    {
      id: "works",
      name: "Workshop",
      families: ["Work Sans"],
      tokens: { ...sizes, "font-display": work, "font-body": work, "text-display": "clamp(3.25rem, 11vw, 10rem)", "weight-display": "700", "weight-heading": "600", "tracking-display": "-0.03em" },
    },
  ],
  corners: [
    { id: "cut", name: "Cut", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "0rem" } },
    { id: "trimmed", name: "Trimmed", tokens: { "radius-control": "0.125rem", "radius-card": "0.25rem", "radius-large": "0.25rem", "radius-pill": "0.125rem" } },
    { id: "eased", name: "Eased", tokens: { "radius-control": "0.5rem", "radius-card": "0.5rem", "radius-large": "1rem", "radius-pill": "0.5rem" } },
  ],
  // Every space and height is counted in units of 8 px.
  densities: [
    { id: "module", name: "Module", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "1rem", "space-lg": "2rem", "space-xl": "3rem", "space-2xl": "4rem", "space-section": "clamp(4rem, 9vw, 8rem)", "control-height": "3rem" } },
    { id: "compact", name: "Compact", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.5rem", "space-lg": "1rem", "space-xl": "2rem", "space-2xl": "3rem", "space-section": "clamp(2rem, 5vw, 4rem)", "control-height": "2.75rem" } },
    { id: "open", name: "Open", tokens: { "space-xs": "0.5rem", "space-sm": "1rem", "space-md": "1.5rem", "space-lg": "3rem", "space-xl": "4rem", "space-2xl": "6rem", "space-section": "clamp(6rem, 13vw, 12rem)", "control-height": "3.5rem" } },
  ],
  motions: [
    { id: "measured", name: "Measured", tokens: { "duration-press": "80ms", "duration-quick": "160ms", "duration-move": "420ms", "duration-scene": "640ms", "duration-hold": "1400ms", "ease-out": "linear", "ease-spring": "linear" } },
    { id: "brisk", name: "Brisk", tokens: { "duration-press": "40ms", "duration-quick": "90ms", "duration-move": "220ms", "duration-scene": "360ms", "duration-hold": "900ms", "ease-out": "linear", "ease-spring": "linear" } },
    { id: "slow", name: "Slow", tokens: { "duration-press": "120ms", "duration-quick": "240ms", "duration-move": "800ms", "duration-scene": "1200ms", "duration-hold": "2200ms", "ease-out": "linear", "ease-spring": "linear" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "90rem",
    "layout-side": "18ch",
    // Flat ink: no depth, only rules.
    "shadow-control": "none",
    "shadow-raised": "0 0 0 1px var(--color-line)",
    "shadow-floating": "0 0 0 2px var(--color-ink)",
    "shadow-sunken": "inset 0 -2px 0 0 var(--color-ink)",
    "shadow-pressed": "inset 0 0 0 2px var(--color-ink)",
  },
  locks: {
    corners: "A module is cut square: a rounded corner would break the line it shares with the next.",
  },
};
