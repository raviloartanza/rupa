// Blueprint: a drawing sheet. White lines on Prussian blue (or blue on white and on vellum),
// three line weights in the proportion 4:2:1, views with their names under them, a title block,
// and dimension lines that show the real size of what they measure.
import type { BaseTone, Theme } from "../../engine/types";

const onBlue = {
  positive: [0.89, 0.12, 165], "positive-soft": [0.34, 0.06, 200],
  caution: [0.91, 0.12, 90], "caution-soft": [0.35, 0.04, 110],
  info: [0.89, 0.07, 220], "info-soft": [0.36, 0.08, 245],
  danger: [0.86, 0.09, 30], "danger-soft": [0.34, 0.07, 320],
  highlight: [1, 0, 0, 0.1],
} satisfies Partial<BaseTone["colours"]>;

const onPaper = {
  positive: [0.42, 0.09, 165], "positive-soft": [0.93, 0.045, 170],
  caution: [0.44, 0.09, 70], "caution-soft": [0.93, 0.065, 90],
  info: [0.42, 0.12, 255], "info-soft": [0.92, 0.035, 240],
  danger: [0.45, 0.16, 28], "danger-soft": [0.92, 0.04, 25],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

/** The faint squared ruling a sheet is drawn on. */
const ruled = (grid: [number, number, number, number]) => ({ "blueprint-grid": grid });

const prussian: BaseTone = {
  id: "prussian",
  name: "Prussian blue",
  tone: "dark",
  colours: {
    ...onBlue,
    ground: [0.305, 0.074, 252], surface: [0.33, 0.076, 252], sunken: [0.27, 0.066, 252],
    ink: [0.97, 0.01, 230], "ink-soft": [0.83, 0.045, 236], line: [0.5, 0.07, 246], edge: [0.72, 0.06, 240],
    "series-2": [0.76, 0.1, 215],
    shade: [0.1, 0.04, 252, 0.3], shadow: [0.1, 0.04, 252, 0.6], scrim: [0.17, 0.05, 252, 0.78],
  },
  own: ruled([0.97, 0.01, 230, 0.07]),
};

const cyanotype: BaseTone = {
  id: "cyanotype",
  name: "Cyanotype",
  tone: "dark",
  colours: {
    ...onBlue,
    ground: [0.4, 0.122, 259], surface: [0.425, 0.124, 259], sunken: [0.365, 0.112, 259],
    ink: [0.985, 0.006, 230], "ink-soft": [0.9, 0.03, 240], line: [0.6, 0.1, 255], edge: [0.8, 0.055, 245],
    "series-2": [0.82, 0.1, 205],
    danger: [0.9, 0.065, 40],
    shade: [0.15, 0.08, 260, 0.3], shadow: [0.15, 0.08, 260, 0.6], scrim: [0.2, 0.08, 260, 0.78],
  },
  own: ruled([0.985, 0.006, 230, 0.08]),
};

const diazo: BaseTone = {
  id: "diazo",
  name: "Diazo print",
  tone: "light",
  colours: {
    ...onPaper,
    ground: [0.972, 0.008, 240], surface: [0.99, 0.004, 240], sunken: [0.945, 0.016, 240],
    ink: [0.33, 0.11, 262], "ink-soft": [0.46, 0.1, 260], line: [0.82, 0.055, 250], edge: [0.55, 0.11, 258],
    "series-2": [0.52, 0.1, 205],
    shade: [0.4, 0.1, 260, 0.14], shadow: [0.3, 0.1, 260, 0.28], scrim: [0.25, 0.08, 260, 0.55],
  },
  own: ruled([0.45, 0.11, 258, 0.09]),
};

const vellum: BaseTone = {
  id: "vellum",
  name: "Tracing vellum",
  tone: "light",
  colours: {
    ...onPaper,
    ground: [0.928, 0.026, 90], surface: [0.952, 0.022, 90], sunken: [0.897, 0.032, 88],
    ink: [0.27, 0.045, 262], "ink-soft": [0.42, 0.048, 262], line: [0.79, 0.04, 90], edge: [0.5, 0.05, 262],
    "series-2": [0.48, 0.09, 205],
    shade: [0.4, 0.05, 80, 0.16], shadow: [0.3, 0.05, 80, 0.3], scrim: [0.22, 0.03, 260, 0.55],
  },
  own: ruled([0.45, 0.07, 262, 0.1]),
};

const b612 = '"B612", "B612 Fallback", "Verdana", sans-serif';
const hand = '"Architects Daughter", "Architects Daughter Fallback", cursive';
const overpass = '"Overpass", "Overpass Fallback", "Segoe UI", sans-serif';

const sizes = { "leading-display": "1.08", "leading-body": "1.6", "weight-body": "400", "weight-strong": "700" };

export const theme: Theme = {
  slug: "blueprint",
  order: 1,
  name: "Blueprint",
  otherNames: ["Cyanotype", "Technical drawing", "Engineering drawing", "Drafting"],
  mood: "technical",
  traits: ["drawing", "lines", "blue", "cyan", "grid", "schematic", "dimensions", "monospace", "engineering", "precise"],
  goodFor: ["product", "portfolio", "marketing"],
  summary: "A working drawing that measures itself: lines, views, a parts list, and a title block.",
  accent: [0.86, 0.15, 90],
  baseTones: [prussian, cyanotype, diazo, vellum],
  types: [
    {
      id: "draughting",
      name: "Draughting",
      families: ["B612"],
      tokens: {
        ...sizes,
        "font-display": b612, "font-body": b612, "blueprint-font-figure": '"B612 Mono", ui-monospace, monospace',
        "text-display": "clamp(2rem, 4.4vw, 3.75rem)", "text-title": "clamp(1.375rem, 2.6vw, 2rem)", "text-heading": "1.0625rem",
        "text-lead": "1.0625rem", "text-body": "0.9375rem", "text-small": "0.8125rem",
        "weight-display": "700", "weight-heading": "700", "tracking-display": "-0.01em",
      },
    },
    {
      id: "lettering",
      name: "Hand lettering",
      families: ["Architects Daughter", "B612"],
      tokens: {
        ...sizes,
        "font-display": hand, "font-body": b612, "blueprint-font-figure": hand,
        "text-display": "clamp(2.25rem, 5vw, 4.25rem)", "text-title": "clamp(1.625rem, 3vw, 2.375rem)", "text-heading": "1.25rem",
        "text-lead": "1.0625rem", "text-body": "0.9375rem", "text-small": "0.875rem",
        "weight-display": "400", "weight-heading": "400", "tracking-display": "0em",
      },
    },
    {
      id: "plotter",
      name: "Plotter",
      families: ["Overpass"],
      tokens: {
        ...sizes,
        "font-display": overpass, "font-body": overpass, "blueprint-font-figure": '"Overpass Mono", ui-monospace, monospace',
        "text-display": "clamp(2.25rem, 5.2vw, 4.5rem)", "text-title": "clamp(1.5rem, 2.9vw, 2.25rem)", "text-heading": "1.1875rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "300", "weight-heading": "600", "tracking-display": "0.005em",
      },
    },
  ],
  corners: [
    { id: "sharp", name: "Sharp", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "62rem" } },
    { id: "eased", name: "Broken edge", tokens: { "radius-control": "0.1875rem", "radius-card": "0.25rem", "radius-large": "0.375rem", "radius-pill": "62rem" } },
    { id: "fillet", name: "Fillet", tokens: { "radius-control": "0.625rem", "radius-card": "0.875rem", "radius-large": "1.25rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "desk", name: "Desk sheet", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.5rem", "space-2xl": "4rem", "space-section": "clamp(3.5rem, 8vw, 6rem)", "control-height": "2.875rem" } },
    { id: "wall", name: "Wall sheet", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2rem", "space-xl": "3.5rem", "space-2xl": "5.5rem", "space-section": "clamp(5rem, 11vw, 9rem)", "control-height": "3.125rem" } },
    { id: "pocket", name: "Pocket sheet", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.125rem", "space-xl": "1.75rem", "space-2xl": "2.75rem", "space-section": "clamp(2.5rem, 5vw, 3.5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "plotter", name: "Plotter", tokens: { "duration-press": "90ms", "duration-quick": "180ms", "duration-move": "420ms", "duration-scene": "1400ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.45, 0.05, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.2, 0.4, 1)" } },
    { id: "pen", name: "By pen", tokens: { "duration-press": "130ms", "duration-quick": "280ms", "duration-move": "700ms", "duration-scene": "2400ms", "duration-hold": "3200ms", "ease-out": "cubic-bezier(0.6, 0.05, 0.3, 1)", "ease-spring": "cubic-bezier(0.3, 1.1, 0.4, 1)" } },
    { id: "instant", name: "Instant", tokens: { "duration-press": "50ms", "duration-quick": "90ms", "duration-move": "200ms", "duration-scene": "600ms", "duration-hold": "1400ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.2, 0.9, 0.2, 1)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "80rem",
    "layout-side": "15rem",
    // A drawing is flat: what stands above another is told by a line, not by a shadow.
    "shadow-control": "0 0 0 0 transparent",
    "shadow-raised": "0 0 0 var(--border-width) var(--color-line)",
    "shadow-floating": "0 0 0 var(--border-width) var(--color-ink), 0 1.5rem 3rem -1rem var(--color-shadow)",
    "shadow-sunken": "inset 0 0 0 var(--border-width) var(--color-edge)",
    "shadow-pressed": "inset 0 0 0 2px var(--color-ink)",
  },
  locks: {},
};
