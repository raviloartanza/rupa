// Claymorphism: inflated clay. Everything is a soft, chunky piece lit from the top
// left, resting on a wide shadow of its own.
import type { BaseTone, Theme } from "../../engine/types";

// The statuses and the second series are the same on every light tone.
const onLight = {
  positive: [0.45, 0.11, 150], "positive-soft": [0.91, 0.07, 150],
  caution: [0.47, 0.1, 68], "caution-soft": [0.92, 0.085, 88],
  info: [0.46, 0.12, 252], "info-soft": [0.905, 0.055, 240],
  danger: [0.47, 0.17, 25], "danger-soft": [0.915, 0.055, 20],
  "series-2": [0.55, 0.11, 200],
  highlight: [1, 0, 0, 0.8],
} satisfies Partial<BaseTone["colours"]>;

const sky: BaseTone = {
  id: "sky",
  name: "Sky",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.94, 0.03, 236], surface: [0.975, 0.013, 236], sunken: [0.91, 0.04, 236],
    ink: [0.27, 0.065, 265], "ink-soft": [0.45, 0.055, 262], line: [0.865, 0.035, 238], edge: [0.58, 0.065, 252],
    shade: [0.48, 0.1, 255, 0.17], shadow: [0.45, 0.1, 258, 0.3], scrim: [0.3, 0.06, 262, 0.45],
  },
};

const cream: BaseTone = {
  id: "cream",
  name: "Cream",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.945, 0.033, 84], surface: [0.978, 0.017, 86], sunken: [0.915, 0.042, 82],
    ink: [0.28, 0.045, 48], "ink-soft": [0.46, 0.045, 52], line: [0.875, 0.035, 80], edge: [0.58, 0.06, 62],
    shade: [0.52, 0.09, 60, 0.17], shadow: [0.5, 0.09, 55, 0.28], scrim: [0.3, 0.04, 50, 0.45],
  },
};

const mint: BaseTone = {
  id: "mint",
  name: "Mint",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.94, 0.038, 168], surface: [0.975, 0.018, 168], sunken: [0.91, 0.046, 168],
    ink: [0.27, 0.045, 195], "ink-soft": [0.45, 0.045, 190], line: [0.865, 0.04, 170], edge: [0.57, 0.06, 185],
    shade: [0.48, 0.08, 190, 0.17], shadow: [0.45, 0.08, 195, 0.28], scrim: [0.3, 0.04, 195, 0.45],
  },
};

const dusk: BaseTone = {
  id: "dusk",
  name: "Dusk",
  tone: "dark",
  colours: {
    ground: [0.235, 0.045, 262], surface: [0.3, 0.052, 262], sunken: [0.205, 0.042, 264],
    ink: [0.96, 0.012, 240], "ink-soft": [0.81, 0.03, 245], line: [0.37, 0.05, 262], edge: [0.66, 0.06, 252],
    positive: [0.84, 0.12, 155], "positive-soft": [0.37, 0.065, 158],
    caution: [0.87, 0.11, 86], "caution-soft": [0.385, 0.06, 80],
    info: [0.83, 0.085, 240], "info-soft": [0.375, 0.08, 255],
    danger: [0.82, 0.1, 20], "danger-soft": [0.37, 0.085, 20],
    "series-2": [0.78, 0.11, 200],
    highlight: [0.78, 0.07, 250, 0.2], shade: [0.09, 0.04, 266, 0.5], shadow: [0.07, 0.035, 268, 0.65],
    scrim: [0.1, 0.03, 265, 0.65],
  },
};

const fallback = '"Fredoka Fallback", ui-rounded, system-ui, sans-serif';

export const theme: Theme = {
  slug: "claymorphism",
  order: 1,
  name: "Claymorphism",
  otherNames: ["Clay", "Clay UI", "Soft 3D", "Puffy"],
  mood: "playful",
  traits: ["clay", "soft", "rounded", "pastel", "3d", "puffy", "squishy", "bouncy", "chunky"],
  goodFor: ["marketing", "product", "commerce"],
  summary: "Inflated clay you want to press.",
  accent: [0.72, 0.165, 32],
  baseTones: [sky, cream, mint, dusk],
  types: [
    {
      id: "plump",
      name: "Plump",
      families: ["Fredoka", "Nunito"],
      tokens: {
        "font-display": `"Fredoka", ${fallback}`, "font-body": '"Nunito", "Nunito Fallback", system-ui, sans-serif',
        "text-display": "clamp(3rem, 7.2vw, 6.25rem)", "text-title": "clamp(2.125rem, 4vw, 3.5rem)", "text-heading": "1.5rem",
        "text-lead": "clamp(1.125rem, 1.5vw, 1.375rem)", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "600", "weight-heading": "600", "weight-body": "600", "weight-strong": "800",
        "leading-display": "1", "leading-body": "1.55", "tracking-display": "-0.01em",
      },
    },
    {
      id: "bouncy",
      name: "Bouncy",
      families: ["Baloo 2", "Nunito Sans"],
      tokens: {
        "font-display": '"Baloo 2", "Baloo 2 Fallback", ui-rounded, system-ui, sans-serif',
        "font-body": '"Nunito Sans", "Nunito Sans Fallback", system-ui, sans-serif',
        "text-display": "clamp(3rem, 7.4vw, 6.5rem)", "text-title": "clamp(2.125rem, 4.1vw, 3.625rem)", "text-heading": "1.625rem",
        "text-lead": "clamp(1.125rem, 1.5vw, 1.375rem)", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "800", "weight-heading": "700", "weight-body": "500", "weight-strong": "800",
        "leading-display": "1.02", "leading-body": "1.55", "tracking-display": "-0.02em",
      },
    },
    {
      id: "airy",
      name: "Airy",
      families: ["Quicksand"],
      tokens: {
        "font-display": '"Quicksand", "Quicksand Fallback", ui-rounded, system-ui, sans-serif',
        "font-body": '"Quicksand", "Quicksand Fallback", ui-rounded, system-ui, sans-serif',
        "text-display": "clamp(2.75rem, 6.6vw, 5.75rem)", "text-title": "clamp(2rem, 3.6vw, 3.125rem)", "text-heading": "1.375rem",
        "text-lead": "clamp(1.125rem, 1.4vw, 1.3125rem)", "text-body": "1.0625rem", "text-small": "0.875rem",
        "weight-display": "700", "weight-heading": "700", "weight-body": "600", "weight-strong": "700",
        "leading-display": "1.06", "leading-body": "1.6", "tracking-display": "-0.02em",
      },
    },
  ],
  corners: [
    { id: "pillow", name: "Pillow", tokens: { "radius-control": "1.25rem", "radius-card": "2.25rem", "radius-large": "3.5rem", "radius-pill": "62rem" } },
    { id: "pebble", name: "Pebble", tokens: { "radius-control": "0.875rem", "radius-card": "1.5rem", "radius-large": "2.25rem", "radius-pill": "62rem" } },
    { id: "bubble", name: "Bubble", tokens: { "radius-control": "1.75rem", "radius-card": "3rem", "radius-large": "4.5rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "comfy", name: "Comfy", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.5rem", "space-2xl": "4rem", "space-section": "clamp(4rem, 9vw, 7.5rem)", "control-height": "3rem" } },
    { id: "snug", name: "Snug", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1rem", "space-xl": "1.75rem", "space-2xl": "2.75rem", "space-section": "clamp(3rem, 6vw, 5rem)", "control-height": "2.75rem" } },
    { id: "airy", name: "Airy", tokens: { "space-xs": "0.5rem", "space-sm": "1rem", "space-md": "1.375rem", "space-lg": "2rem", "space-xl": "3.25rem", "space-2xl": "5.5rem", "space-section": "clamp(5rem, 12vw, 10rem)", "control-height": "3.375rem" } },
  ],
  motions: [
    { id: "squishy", name: "Squishy", tokens: { "duration-press": "120ms", "duration-quick": "260ms", "duration-move": "520ms", "duration-scene": "900ms", "duration-hold": "700ms", "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)", "ease-spring": "cubic-bezier(0.34, 1.7, 0.5, 1)", "claymorphism-squash": "0.08", "claymorphism-lift": "0.375rem" } },
    { id: "gentle", name: "Gentle", tokens: { "duration-press": "180ms", "duration-quick": "340ms", "duration-move": "640ms", "duration-scene": "1100ms", "duration-hold": "900ms", "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)", "ease-spring": "cubic-bezier(0.3, 1.25, 0.6, 1)", "claymorphism-squash": "0.035", "claymorphism-lift": "0.25rem" } },
    { id: "snappy", name: "Snappy", tokens: { "duration-press": "70ms", "duration-quick": "160ms", "duration-move": "320ms", "duration-scene": "560ms", "duration-hold": "350ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.3, 1)", "ease-spring": "cubic-bezier(0.3, 1.5, 0.6, 1)", "claymorphism-squash": "0.055", "claymorphism-lift": "0.1875rem" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "76rem",
    "layout-side": "15.5rem",
    // Clay: a wide soft shadow below, dark inside along the bottom right, light inside along the top left.
    "shadow-control": "0 0.75rem 1.25rem -0.625rem var(--color-shadow), inset -0.25rem -0.3rem 0.5rem var(--color-shade), inset 0.25rem 0.3rem 0.5rem var(--color-highlight)",
    "shadow-raised": "0 1.75rem 2.75rem -1.25rem var(--color-shadow), inset -0.5rem -0.6rem 1.125rem var(--color-shade), inset 0.5rem 0.6rem 1.125rem var(--color-highlight)",
    "shadow-floating": "0 3rem 4.5rem -1.5rem var(--color-shadow), inset -0.625rem -0.75rem 1.25rem var(--color-shade), inset 0.625rem 0.75rem 1.25rem var(--color-highlight)",
    "shadow-sunken": "inset 0.25rem 0.3rem 0.625rem var(--color-shade), inset -0.25rem -0.3rem 0.625rem var(--color-highlight)",
    "shadow-pressed": "0 0.25rem 0.5rem -0.375rem var(--color-shadow), inset 0.3rem 0.4rem 0.75rem var(--color-shade), inset -0.2rem -0.25rem 0.5rem var(--color-highlight)",
  },
  locks: {},
};
