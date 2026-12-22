// Glassmorphism: thick glass floating in deep water, among animals that make their own light.
// Each pane frosts what lies behind it and takes its tint from whatever passes beneath. The
// visitor's accent is the one solid colour; each tone brings the water, the lights of the
// creatures, the glass fill, and how far the glass dims or lifts what it frosts.
import type { Oklch } from "../../engine/colour";
import type { BaseTone, Theme } from "../../engine/types";

/** The water, the four creature lights, and the glass of one tone. */
const sea = (top: Oklch, deep: Oklch, [a, b, c, d]: Oklch[], light: Oklch, fill: Oklch, dim: string, pool: string) => ({
  "glassmorphism-water-top": top,
  "glassmorphism-water-deep": deep,
  "glassmorphism-glow-a": a,
  "glassmorphism-glow-b": b,
  "glassmorphism-glow-c": c,
  "glassmorphism-glow-d": d,
  // The bright edge a thick pane catches.
  "glassmorphism-light": light,
  "glassmorphism-fill": fill,
  "glassmorphism-dim": dim,
  // How dense the pool of ground colour is under words that lie on open water.
  "glassmorphism-pool": pool,
});

// In the dark the creatures are lamps; the glass dims what it frosts, so white words keep 4.5:1.
const dark = {
  positive: [0.85, 0.15, 160], "positive-soft": [0.32, 0.07, 165],
  caution: [0.87, 0.13, 85], "caution-soft": [0.34, 0.07, 75],
  info: [0.85, 0.09, 230], "info-soft": [0.32, 0.08, 250],
  danger: [0.82, 0.11, 25], "danger-soft": [0.32, 0.09, 20],
  "series-2": [0.82, 0.13, 205],
  shade: [0, 0, 0, 0.3], highlight: [1, 0, 0, 0.14], shadow: [0.06, 0.03, 260, 0.6], scrim: [0.09, 0.03, 260, 0.7],
} satisfies Partial<BaseTone["colours"]>;

// In daylight the water is pale and the animals are ink-strong; the glass lifts what it frosts.
const light = {
  positive: [0.4, 0.1, 160], "positive-soft": [0.91, 0.08, 160],
  caution: [0.42, 0.09, 65], "caution-soft": [0.92, 0.09, 85],
  info: [0.42, 0.12, 250], "info-soft": [0.91, 0.05, 245],
  danger: [0.45, 0.17, 25], "danger-soft": [0.91, 0.05, 20],
  "series-2": [0.46, 0.1, 225],
  highlight: [1, 0, 0, 0.7],
} satisfies Partial<BaseTone["colours"]>;

const abyss: BaseTone = {
  id: "abyss",
  name: "Abyss",
  tone: "dark",
  colours: {
    ...dark,
    ground: [0.17, 0.04, 255], surface: [0.22, 0.042, 253], sunken: [0.14, 0.033, 258],
    ink: [0.97, 0.012, 220], "ink-soft": [0.85, 0.03, 225], line: [0.36, 0.045, 250], edge: [0.66, 0.05, 235],
  },
  own: sea([0.37, 0.085, 235], [0.13, 0.04, 265], [[0.84, 0.13, 200], [0.73, 0.2, 345], [0.88, 0.18, 135], [0.83, 0.15, 75]], [0.95, 0.03, 210], [0.24, 0.045, 250, 0.5], "0.6", "84%"),
};

const kelp: BaseTone = {
  id: "kelp",
  name: "Kelp forest",
  tone: "dark",
  colours: {
    ...dark,
    ground: [0.18, 0.034, 180], surface: [0.23, 0.038, 180], sunken: [0.15, 0.03, 185],
    ink: [0.97, 0.015, 160], "ink-soft": [0.85, 0.035, 165], line: [0.37, 0.045, 175], edge: [0.67, 0.05, 170],
    "series-2": [0.86, 0.15, 120],
  },
  own: sea([0.38, 0.075, 170], [0.14, 0.035, 195], [[0.86, 0.15, 120], [0.8, 0.14, 55], [0.85, 0.12, 195], [0.9, 0.13, 95]], [0.95, 0.035, 165], [0.25, 0.04, 180, 0.5], "0.6", "84%"),
};

const shallows: BaseTone = {
  id: "shallows",
  name: "Shallows",
  tone: "light",
  colours: {
    ...light,
    ground: [0.95, 0.025, 215], surface: [0.975, 0.014, 215], sunken: [0.92, 0.032, 218],
    ink: [0.24, 0.06, 250], "ink-soft": [0.37, 0.06, 245], line: [0.82, 0.045, 225], edge: [0.49, 0.07, 240],
    shade: [0.35, 0.09, 240, 0.12], shadow: [0.35, 0.09, 240, 0.28], scrim: [0.3, 0.07, 240, 0.5],
  },
  own: sea([0.93, 0.055, 205], [0.74, 0.1, 232], [[0.58, 0.13, 215], [0.6, 0.2, 350], [0.62, 0.16, 150], [0.68, 0.17, 55]], [1, 0, 0], [0.99, 0.01, 215, 0.56], "1.08", "52%"),
};

const reef: BaseTone = {
  id: "reef",
  name: "Reef at noon",
  tone: "light",
  colours: {
    ...light,
    ground: [0.955, 0.028, 80], surface: [0.978, 0.016, 80], sunken: [0.925, 0.036, 76],
    ink: [0.25, 0.05, 220], "ink-soft": [0.38, 0.055, 215], line: [0.82, 0.05, 85], edge: [0.49, 0.065, 205],
    "series-2": [0.45, 0.09, 195],
    shade: [0.4, 0.08, 70, 0.12], shadow: [0.35, 0.07, 200, 0.26], scrim: [0.3, 0.05, 220, 0.5],
  },
  own: sea([0.95, 0.05, 85], [0.76, 0.1, 190], [[0.58, 0.12, 195], [0.63, 0.19, 25], [0.6, 0.17, 320], [0.68, 0.16, 70]], [1, 0, 0], [0.99, 0.012, 85, 0.56], "1.06", "52%"),
};

const figtree = '"Figtree", "Figtree Fallback", "Segoe UI", sans-serif';
const sora = '"Sora", "Sora Fallback", "Segoe UI", sans-serif';
const urbanist = '"Urbanist", "Urbanist Fallback", "Segoe UI", sans-serif';

const sizes = { "leading-body": "1.6", "weight-body": "500", "weight-strong": "600", "font-body": figtree, "text-body": "1rem", "text-small": "0.875rem", "text-lead": "1.1875rem" };

export const theme: Theme = {
  slug: "glassmorphism",
  order: 12,
  name: "Glassmorphism",
  otherNames: ["Glass UI", "Frosted glass", "Liquid glass", "Glass morphism", "Acrylic"],
  mood: "futuristic",
  traits: ["glass", "frosted", "blur", "translucent", "depth", "layers", "water", "glow", "refraction", "float"],
  goodFor: ["product", "marketing", "events"],
  summary: "Thick glass floating over living light: it frosts, bends, and takes its tint from what passes beneath.",
  accent: [0.74, 0.17, 35],
  baseTones: [abyss, shallows, kelp, reef],
  types: [
    {
      id: "current",
      name: "Current",
      families: ["Figtree"],
      tokens: {
        ...sizes,
        "font-display": figtree,
        "text-display": "clamp(3rem, 8vw, 7.5rem)", "text-title": "clamp(2rem, 4.4vw, 3.75rem)", "text-heading": "1.375rem",
        "weight-display": "600", "weight-heading": "600", "leading-display": "1", "tracking-display": "-0.03em",
      },
    },
    {
      id: "sonar",
      name: "Sonar wide",
      families: ["Sora", "Figtree"],
      tokens: {
        ...sizes,
        "font-display": sora,
        "text-display": "clamp(2.625rem, 6.6vw, 6.25rem)", "text-title": "clamp(1.75rem, 3.6vw, 3.125rem)", "text-heading": "1.25rem",
        "weight-display": "600", "weight-heading": "600", "leading-display": "1.06", "tracking-display": "-0.035em",
      },
    },
    {
      id: "tide",
      name: "Tide chart",
      families: ["Urbanist", "Figtree"],
      tokens: {
        ...sizes,
        "font-display": urbanist,
        "text-display": "clamp(3.25rem, 8.8vw, 8.25rem)", "text-title": "clamp(2.125rem, 4.8vw, 4rem)", "text-heading": "1.5rem",
        "weight-display": "300", "weight-heading": "600", "leading-display": "0.98", "tracking-display": "-0.02em",
      },
    },
  ],
  corners: [
    { id: "pebble", name: "Sea pebble", tokens: { "radius-control": "62rem", "radius-card": "2rem", "radius-large": "3rem", "radius-pill": "62rem" } },
    { id: "pane", name: "Tank pane", tokens: { "radius-control": "0.625rem", "radius-card": "0.875rem", "radius-large": "1.25rem", "radius-pill": "62rem" } },
    { id: "bubble", name: "Bubble", tokens: { "radius-control": "62rem", "radius-card": "3rem", "radius-large": "4.5rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "swim", name: "Swim", tokens: { "space-xs": "0.375rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.75rem", "space-xl": "2.75rem", "space-2xl": "4.5rem", "space-section": "clamp(5rem, 12vw, 9rem)", "control-height": "3rem" } },
    { id: "shoal", name: "Shoal", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.25rem", "space-xl": "2rem", "space-2xl": "3rem", "space-section": "clamp(3.5rem, 7vw, 5rem)", "control-height": "2.75rem" } },
    { id: "open", name: "Open water", tokens: { "space-xs": "0.5rem", "space-sm": "0.875rem", "space-md": "1.25rem", "space-lg": "2.25rem", "space-xl": "3.75rem", "space-2xl": "6rem", "space-section": "clamp(7rem, 16vw, 13rem)", "control-height": "3.25rem" } },
  ],
  motions: [
    { id: "drift", name: "Drift", tokens: { "duration-press": "120ms", "duration-quick": "260ms", "duration-move": "600ms", "duration-scene": "1400ms", "duration-hold": "3000ms", "ease-out": "cubic-bezier(0.22, 0.8, 0.24, 1)", "ease-spring": "cubic-bezier(0.34, 1.45, 0.5, 1)" } },
    { id: "slack", name: "Slack tide", tokens: { "duration-press": "180ms", "duration-quick": "420ms", "duration-move": "1000ms", "duration-scene": "2400ms", "duration-hold": "4200ms", "ease-out": "cubic-bezier(0.4, 0.2, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.2, 0.5, 1)" } },
    { id: "dart", name: "Dart", tokens: { "duration-press": "70ms", "duration-quick": "150ms", "duration-move": "340ms", "duration-scene": "800ms", "duration-hold": "1800ms", "ease-out": "cubic-bezier(0.1, 0.85, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.8, 0.4, 1)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "76rem",
    "layout-side": "16rem",
    // How much a pane frosts, and how thick its edge reads.
    "glassmorphism-blur": "1.125rem",
    "glassmorphism-thick": "0.75rem",
    "shadow-control": "0 0.5rem 1rem -0.5rem var(--color-shadow)",
    "shadow-raised": "0 1rem 2rem -1rem var(--color-shadow)",
    "shadow-floating": "0 2rem 4rem -1.5rem var(--color-shadow)",
    "shadow-sunken": "inset 0 0.125rem 0.5rem var(--color-shade)",
    "shadow-pressed": "inset 0 0.25rem 0.75rem var(--color-shade)",
  },
  locks: {},
};
