// Hardware: a rack of machined panels lit from above. Screws in the corners, engraved labels,
// lamps that say what is on, needles that say how much, and knobs that really turn.
import type { BaseTone, Theme } from "../../engine/types";

// The statuses and the second series are the same on both light tones, and on both dark ones.
const onLight = {
  positive: [0.38, 0.1, 152], "positive-soft": [0.91, 0.065, 152],
  caution: [0.39, 0.085, 66], "caution-soft": [0.92, 0.085, 90],
  info: [0.38, 0.12, 250], "info-soft": [0.91, 0.04, 245],
  danger: [0.36, 0.15, 27], "danger-soft": [0.91, 0.05, 25],
  "series-2": [0.42, 0.1, 230],
  highlight: [1, 0, 0, 0.75],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.82, 0.16, 150], "positive-soft": [0.31, 0.065, 152],
  caution: [0.86, 0.14, 84], "caution-soft": [0.32, 0.06, 78],
  info: [0.82, 0.1, 235], "info-soft": [0.31, 0.065, 248],
  danger: [0.8, 0.12, 25], "danger-soft": [0.3, 0.08, 25],
  "series-2": [0.82, 0.1, 210],
} satisfies Partial<BaseTone["colours"]>;

/** A tone's metal: the glass of a display and what glows in it, the brushing, the knobs, the screws. */
const metal = (glass: number, hue: number, grain: number, steel: [number, number, number], screw: number) => ({
  "hardware-glass": [glass, 0.02, hue] as [number, number, number],
  "hardware-glow": [0.93, 0.07, hue] as [number, number, number],
  "hardware-grain": [1, 0, 0, grain] as [number, number, number, number],
  "hardware-steel": steel,
  "hardware-screw": [screw, 0.01, 250] as [number, number, number],
});

const aluminium: BaseTone = {
  id: "aluminium",
  name: "Brushed aluminium",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.77, 0.007, 250], surface: [0.86, 0.005, 250], sunken: [0.935, 0.004, 250],
    ink: [0.21, 0.012, 260], "ink-soft": [0.36, 0.014, 260], line: [0.68, 0.008, 250], edge: [0.45, 0.012, 255],
    shade: [0.35, 0.02, 260, 0.28], shadow: [0.2, 0.02, 260, 0.38], scrim: [0.15, 0.01, 260, 0.58],
  },
  own: metal(0.24, 195, 0.3, [0.76, 0.008, 250], 0.52),
};

const graphite: BaseTone = {
  id: "graphite",
  name: "Graphite",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.17, 0.006, 260], surface: [0.255, 0.008, 260], sunken: [0.13, 0.006, 260],
    ink: [0.95, 0.006, 250], "ink-soft": [0.76, 0.012, 250], line: [0.37, 0.01, 260], edge: [0.64, 0.014, 255],
    highlight: [0.75, 0.01, 250, 0.28], shade: [0, 0, 0, 0.5], shadow: [0, 0, 0, 0.7], scrim: [0.05, 0.01, 260, 0.75],
  },
  own: metal(0.11, 185, 0.035, [0.46, 0.01, 255], 0.55),
};

const enamel: BaseTone = {
  id: "enamel",
  name: "Cream enamel",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.8, 0.028, 88], surface: [0.895, 0.03, 90], sunken: [0.955, 0.018, 92],
    ink: [0.23, 0.022, 60], "ink-soft": [0.39, 0.03, 60], line: [0.73, 0.035, 85], edge: [0.47, 0.035, 70],
    shade: [0.4, 0.05, 70, 0.24], shadow: [0.25, 0.04, 60, 0.34], scrim: [0.2, 0.02, 60, 0.55],
  },
  own: metal(0.25, 80, 0.12, [0.74, 0.02, 85], 0.54),
};

const field: BaseTone = {
  id: "field",
  name: "Field green",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.245, 0.025, 148], surface: [0.33, 0.03, 148], sunken: [0.2, 0.022, 148],
    ink: [0.96, 0.015, 110], "ink-soft": [0.83, 0.025, 120], line: [0.45, 0.03, 148], edge: [0.71, 0.035, 135],
    highlight: [0.85, 0.04, 130, 0.26], shade: [0.08, 0.02, 148, 0.5], shadow: [0.06, 0.02, 148, 0.65], scrim: [0.1, 0.02, 148, 0.72],
  },
  own: metal(0.16, 140, 0.04, [0.52, 0.02, 140], 0.6),
};

const barlow = '"Barlow Condensed", "Barlow Condensed Fallback", "Arial Narrow", sans-serif';
const b612 = '"B612", "B612 Fallback", "Arial", sans-serif';
const dm = '"DM Sans", "DM Sans Fallback", "Helvetica Neue", Arial, sans-serif';

/** Engraving is small and even; only the headline and a readout are large. */
const sizes = { "leading-display": "0.96", "weight-body": "400", "weight-strong": "600" };

export const theme: Theme = {
  slug: "hardware",
  order: 13,
  name: "Hardware",
  otherNames: ["Skeuomorphic", "Control panel", "Rack", "Instrument", "Machined"],
  mood: "technical",
  traits: ["hardware", "metal", "knobs", "dials", "meters", "lamps", "switches", "engraved", "aluminium", "analog", "panel"],
  goodFor: ["product", "marketing", "commerce"],
  summary: "A machined panel you want to turn every knob of.",
  accent: [0.68, 0.19, 45],
  baseTones: [aluminium, graphite, enamel, field],
  types: [
    {
      id: "engraved",
      name: "Engraved",
      families: ["Barlow Condensed"],
      tokens: {
        ...sizes,
        "font-display": barlow, "font-body": barlow, "hardware-font-readout": '"Share Tech Mono", ui-monospace, monospace',
        "text-display": "clamp(3.25rem, 7.4vw, 6.75rem)", "text-title": "clamp(2rem, 3.4vw, 3rem)", "text-heading": "1.375rem",
        "text-lead": "1.3125rem", "text-body": "1.125rem", "text-small": "0.9375rem",
        "weight-display": "600", "weight-heading": "600", "leading-body": "1.4", "tracking-display": "-0.005em",
      },
    },
    {
      id: "cockpit",
      name: "Cockpit",
      families: ["B612"],
      tokens: {
        ...sizes,
        "font-display": b612, "font-body": b612, "hardware-font-readout": '"B612 Mono", ui-monospace, monospace',
        "text-display": "clamp(2.375rem, 5vw, 4.5rem)", "text-title": "clamp(1.625rem, 2.6vw, 2.25rem)", "text-heading": "1.0625rem",
        "text-lead": "1.0625rem", "text-body": "0.9375rem", "text-small": "0.8125rem",
        "weight-display": "700", "weight-heading": "700", "leading-body": "1.5", "tracking-display": "-0.02em",
      },
    },
    {
      id: "bench",
      name: "Bench",
      families: ["DM Sans"],
      tokens: {
        ...sizes,
        "font-display": dm, "font-body": dm, "hardware-font-readout": '"IBM Plex Mono", ui-monospace, monospace',
        "text-display": "clamp(2.625rem, 5.6vw, 5.25rem)", "text-title": "clamp(1.75rem, 2.8vw, 2.5rem)", "text-heading": "1.125rem",
        "text-lead": "1.125rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "700", "weight-heading": "700", "leading-body": "1.5", "tracking-display": "-0.03em",
      },
    },
  ],
  corners: [
    { id: "machined", name: "Machined", tokens: { "radius-control": "0.25rem", "radius-card": "0.375rem", "radius-large": "0.625rem", "radius-pill": "62rem" } },
    { id: "milled", name: "Milled", tokens: { "radius-control": "0.625rem", "radius-card": "0.875rem", "radius-large": "1.25rem", "radius-pill": "62rem" } },
    { id: "sheared", name: "Sheared", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "0.125rem" } },
  ],
  densities: [
    { id: "rack", name: "Rack", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.25rem", "space-2xl": "3.5rem", "space-section": "clamp(2.5rem, 5vw, 4rem)", "control-height": "2.875rem" } },
    { id: "packed", name: "Packed", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1rem", "space-xl": "1.5rem", "space-2xl": "2.25rem", "space-section": "clamp(1.5rem, 3vw, 2.5rem)", "control-height": "2.75rem" } },
    { id: "open", name: "Open", tokens: { "space-xs": "0.375rem", "space-sm": "0.875rem", "space-md": "1.375rem", "space-lg": "2.25rem", "space-xl": "3rem", "space-2xl": "5rem", "space-section": "clamp(4rem, 8vw, 7rem)", "control-height": "3.25rem" } },
  ],
  motions: [
    // A detent: quick, and a little past the mark before it settles.
    { id: "detent", name: "Detent", tokens: { "duration-press": "60ms", "duration-quick": "120ms", "duration-move": "520ms", "duration-scene": "1100ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.34, 1.56, 0.44, 1)" } },
    { id: "damped", name: "Damped", tokens: { "duration-press": "100ms", "duration-quick": "200ms", "duration-move": "900ms", "duration-scene": "1700ms", "duration-hold": "2200ms", "ease-out": "cubic-bezier(0.16, 1, 0.3, 1)", "ease-spring": "cubic-bezier(0.22, 1.18, 0.36, 1)" } },
    { id: "servo", name: "Servo", tokens: { "duration-press": "40ms", "duration-quick": "90ms", "duration-move": "320ms", "duration-scene": "700ms", "duration-hold": "1200ms", "ease-out": "linear", "ease-spring": "linear" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "80rem",
    "layout-side": "13rem",
    // Lit from straight above: a bright top edge, a dark bottom edge, a shadow below.
    "shadow-control": "inset 0 1px 0 var(--color-highlight), inset 0 -2px 0 var(--color-shade), 0 2px 3px var(--color-shadow)",
    "shadow-raised": "inset 0 1px 0 var(--color-highlight), inset 0 -1px 0 var(--color-shade), 0 0 0 1px var(--color-shade), 0 3px 8px -2px var(--color-shadow)",
    "shadow-floating": "inset 0 1px 0 var(--color-highlight), 0 0 0 1px var(--color-shade), 0 1.75rem 3rem -0.75rem var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 5px var(--color-shade), inset 0 0 0 1px var(--color-shade), 0 1px 0 var(--color-highlight)",
    "shadow-pressed": "inset 0 2px 4px var(--color-shade), inset 0 0 0 2px var(--color-ink)",
  },
  locks: {},
};
