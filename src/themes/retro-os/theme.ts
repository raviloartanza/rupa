// Retro OS: a desk of grey plastic. Everything is a window or a part of one, raised or
// sunken by two one-pixel rings lit from the top left, on a desktop of its own colour.
import type { BaseTone, Theme } from "../../engine/types";

// Statuses and the second series are the same on every light tone.
const onLight = {
  positive: [0.36, 0.1, 152], "positive-soft": [0.91, 0.07, 150],
  caution: [0.38, 0.085, 70], "caution-soft": [0.93, 0.09, 92],
  info: [0.38, 0.13, 258], "info-soft": [0.91, 0.045, 245],
  danger: [0.4, 0.17, 27], "danger-soft": [0.91, 0.05, 25],
  "series-2": [0.45, 0.085, 195],
  highlight: [1, 0, 0],
  scrim: [0.2, 0.03, 265, 0.35],
} satisfies Partial<BaseTone["colours"]>;

const pewter: BaseTone = {
  id: "pewter",
  name: "Pewter",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.822, 0.006, 255], surface: [0.845, 0.006, 255], sunken: [0.99, 0.003, 100],
    ink: [0.18, 0.012, 265], "ink-soft": [0.36, 0.022, 262], line: [0.925, 0.004, 255], edge: [0.45, 0.012, 262],
    shade: [0.58, 0.012, 260], shadow: [0.15, 0.012, 265],
  },
  own: { "retro-os-desktop": [0.52, 0.075, 252] },
};

const beige: BaseTone = {
  id: "beige",
  name: "Beige box",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.855, 0.034, 84], surface: [0.877, 0.033, 84], sunken: [0.988, 0.01, 90],
    ink: [0.2, 0.022, 60], "ink-soft": [0.38, 0.032, 62], line: [0.945, 0.024, 86], edge: [0.47, 0.034, 68],
    shade: [0.6, 0.038, 75], shadow: [0.17, 0.022, 60],
  },
  own: { "retro-os-desktop": [0.49, 0.065, 148] },
};

const seaglass: BaseTone = {
  id: "seaglass",
  name: "Sea glass",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.862, 0.03, 185], surface: [0.882, 0.029, 185], sunken: [0.99, 0.008, 185],
    ink: [0.19, 0.028, 230], "ink-soft": [0.37, 0.04, 220], line: [0.945, 0.018, 185], edge: [0.47, 0.035, 200],
    shade: [0.6, 0.038, 195], shadow: [0.16, 0.03, 230],
  },
  own: { "retro-os-desktop": [0.46, 0.085, 355] },
};

const night: BaseTone = {
  id: "night",
  name: "Night shift",
  tone: "dark",
  colours: {
    ground: [0.33, 0.014, 265], surface: [0.37, 0.016, 265], sunken: [0.215, 0.014, 265],
    ink: [0.95, 0.005, 260], "ink-soft": [0.83, 0.012, 260], line: [0.47, 0.014, 265], edge: [0.7, 0.012, 262],
    positive: [0.85, 0.13, 152], "positive-soft": [0.34, 0.07, 155],
    caution: [0.88, 0.11, 88], "caution-soft": [0.35, 0.06, 80],
    info: [0.84, 0.085, 245], "info-soft": [0.34, 0.075, 258],
    danger: [0.84, 0.09, 22], "danger-soft": [0.34, 0.085, 22],
    "series-2": [0.78, 0.1, 195],
    highlight: [0.62, 0.014, 262], shade: [0.23, 0.012, 265], shadow: [0.08, 0.01, 265],
    scrim: [0.08, 0.015, 265, 0.55],
  },
  own: { "retro-os-desktop": [0.21, 0.045, 255] },
};

// Two one-pixel rings, the outer one darkest below and lightest above: raised. Turned
// round they are a hollow.
const raised = "inset -1px -1px 0 var(--color-shadow), inset 1px 1px 0 var(--color-highlight), inset -2px -2px 0 var(--color-shade), inset 2px 2px 0 var(--color-line)";

const chrome = '"Pixelify Sans", "Pixelify Sans Fallback", ui-monospace, monospace';
const text = '"Arimo", Arial, Helvetica, sans-serif';

export const theme: Theme = {
  slug: "retro-os",
  order: 11,
  name: "Retro OS",
  otherNames: ["Retro desktop", "Vintage computing", "Old computer", "90s UI"],
  mood: "retro",
  traits: ["retro", "bevel", "windows", "desktop", "pixel", "grey", "90s", "nostalgic", "floppy"],
  goodFor: ["marketing", "product", "portfolio"],
  summary: "A desk of grey windows you can drag about.",
  accent: [0.39, 0.165, 263],
  baseTones: [pewter, beige, seaglass, night],
  types: [
    {
      id: "desk",
      name: "Desk",
      families: ["Pixelify Sans", "Arimo"],
      tokens: {
        "font-display": chrome, "font-body": text,
        "text-display": "clamp(2.75rem, 5.4vw, 4.75rem)", "text-title": "clamp(1.875rem, 3.2vw, 2.75rem)", "text-heading": "1.25rem",
        "text-lead": "clamp(1.0625rem, 1.35vw, 1.25rem)", "text-body": "0.9375rem", "text-small": "0.8125rem",
        "weight-display": "600", "weight-heading": "600", "weight-body": "400", "weight-strong": "700",
        "leading-display": "1", "leading-body": "1.45", "tracking-display": "0em",
      },
    },
    {
      id: "bitmap",
      name: "Bitmap",
      families: ["Silkscreen", "Arimo"],
      tokens: {
        "font-display": '"Silkscreen", "Silkscreen Fallback", ui-monospace, monospace', "font-body": text,
        "text-display": "clamp(2rem, 4vw, 3.5rem)", "text-title": "clamp(1.375rem, 2.3vw, 2rem)", "text-heading": "1rem",
        "text-lead": "clamp(1.0625rem, 1.35vw, 1.25rem)", "text-body": "0.9375rem", "text-small": "0.8125rem",
        "weight-display": "700", "weight-heading": "400", "weight-body": "400", "weight-strong": "700",
        "leading-display": "1.1", "leading-body": "1.5", "tracking-display": "-0.02em",
      },
    },
    {
      id: "typed",
      name: "Typed",
      families: ["VT323", "IBM Plex Mono"],
      tokens: {
        "font-display": '"VT323", ui-monospace, monospace', "font-body": '"IBM Plex Mono", ui-monospace, monospace',
        "text-display": "clamp(3.25rem, 6.8vw, 6rem)", "text-title": "clamp(2.25rem, 3.8vw, 3.25rem)", "text-heading": "1.625rem",
        "text-lead": "clamp(1rem, 1.2vw, 1.125rem)", "text-body": "0.875rem", "text-small": "0.8125rem",
        "weight-display": "400", "weight-heading": "400", "weight-body": "400", "weight-strong": "700",
        "leading-display": "0.95", "leading-body": "1.55", "tracking-display": "0em",
      },
    },
  ],
  corners: [
    { id: "square", name: "Square", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "0rem" } },
    { id: "nicked", name: "Nicked", tokens: { "radius-control": "0.125rem", "radius-card": "0.1875rem", "radius-large": "0.25rem", "radius-pill": "0.125rem" } },
    { id: "eased", name: "Eased", tokens: { "radius-control": "0.25rem", "radius-card": "0.375rem", "radius-large": "0.5rem", "radius-pill": "0.25rem" } },
  ],
  densities: [
    { id: "standard", name: "Standard", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.25rem", "space-xl": "2rem", "space-2xl": "3.5rem", "space-section": "clamp(3rem, 8vw, 6rem)", "control-height": "2.75rem" } },
    { id: "compact", name: "Compact", tokens: { "space-xs": "0.1875rem", "space-sm": "0.375rem", "space-md": "0.5rem", "space-lg": "0.875rem", "space-xl": "1.375rem", "space-2xl": "2.25rem", "space-section": "clamp(2rem, 5vw, 4rem)", "control-height": "2.75rem" } },
    { id: "roomy", name: "Roomy", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.125rem", "space-lg": "1.75rem", "space-xl": "2.75rem", "space-2xl": "5rem", "space-section": "clamp(4rem, 11vw, 8.5rem)", "control-height": "3.25rem" } },
  ],
  motions: [
    { id: "stepped", name: "Stepped", tokens: { "duration-press": "0ms", "duration-quick": "150ms", "duration-move": "420ms", "duration-scene": "1200ms", "duration-hold": "600ms", "ease-out": "steps(4, end)", "ease-spring": "steps(12, end)" } },
    { id: "instant", name: "Instant", tokens: { "duration-press": "0ms", "duration-quick": "0ms", "duration-move": "0ms", "duration-scene": "0ms", "duration-hold": "300ms", "ease-out": "step-end", "ease-spring": "step-end" } },
    { id: "modem", name: "Dial-up", tokens: { "duration-press": "80ms", "duration-quick": "320ms", "duration-move": "900ms", "duration-scene": "2600ms", "duration-hold": "900ms", "ease-out": "steps(3, end)", "ease-spring": "steps(8, end)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "82rem",
    "layout-side": "15rem",
    "shadow-control": raised,
    // A window: the two rings, a frame round them, and a flat shadow on the desktop.
    "shadow-raised": `${raised}, 0 0 0 1px var(--color-shadow), 0.375rem 0.375rem 0 1px var(--color-scrim)`,
    "shadow-floating": `${raised}, 0 0 0 1px var(--color-shadow), 0.875rem 0.875rem 0 1px var(--color-scrim)`,
    "shadow-sunken": "inset -1px -1px 0 var(--color-highlight), inset 1px 1px 0 var(--color-shade), inset -2px -2px 0 var(--color-line), inset 2px 2px 0 var(--color-shadow)",
    "shadow-pressed": "inset -1px -1px 0 var(--color-highlight), inset 1px 1px 0 var(--color-shadow), inset -2px -2px 0 var(--color-line), inset 2px 2px 0 var(--color-shade)",
  },
  locks: {
    corners: "Its bevels are drawn round a square corner: rounded ones would make it a modern app in grey.",
  },
};
