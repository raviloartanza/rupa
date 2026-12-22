// Neobrutalism: flat blocks, thick borders, one hard shadow. Everything has weight: a pressed
// block sinks into its shadow and shoves its neighbours. Each tone brings two block colours of
// its own beside the visitor's accent, and one dark lettering that reads on both.
import type { BaseTone, Theme } from "../../engine/types";

type Colour = [number, number, number];

/** The two block colours, and the lettering on them. */
const blocks = (a: Colour, b: Colour, on: Colour) => ({ "neobrutalism-block-a": a, "neobrutalism-block-b": b, "neobrutalism-on-block": on });

const onLight = {
  positive: [0.38, 0.11, 152], "positive-soft": [0.9, 0.12, 150],
  caution: [0.4, 0.09, 65], "caution-soft": [0.91, 0.13, 92],
  info: [0.4, 0.15, 262], "info-soft": [0.89, 0.07, 240],
  danger: [0.43, 0.18, 27], "danger-soft": [0.88, 0.08, 25],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.88, 0.17, 145], "positive-soft": [0.33, 0.08, 148],
  caution: [0.9, 0.14, 92], "caution-soft": [0.36, 0.07, 80],
  info: [0.87, 0.08, 230], "info-soft": [0.34, 0.09, 255],
  danger: [0.84, 0.11, 28], "danger-soft": [0.33, 0.1, 25],
  highlight: [1, 0, 0, 0.14],
} satisfies Partial<BaseTone["colours"]>;

const spearmint: BaseTone = {
  id: "spearmint",
  name: "Spearmint",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.91, 0.08, 165], surface: [0.985, 0.012, 100], sunken: [0.86, 0.09, 166],
    ink: [0.18, 0.035, 290], "ink-soft": [0.36, 0.05, 290], line: [0.45, 0.05, 290], edge: [0.18, 0.035, 290],
    "series-2": [0.5, 0.2, 280],
    shade: [0.2, 0.05, 290, 0.2], shadow: [0.18, 0.035, 290], scrim: [0.25, 0.08, 290, 0.7],
  },
  own: blocks([0.78, 0.16, 352], [0.79, 0.11, 290], [0.18, 0.035, 290]),
};

const butcher: BaseTone = {
  id: "butcher",
  name: "Butcher paper",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.94, 0.035, 80], surface: [0.985, 0.012, 85], sunken: [0.895, 0.05, 78],
    ink: [0.2, 0.02, 50], "ink-soft": [0.39, 0.035, 55], line: [0.48, 0.035, 60], edge: [0.2, 0.02, 50],
    "series-2": [0.5, 0.17, 255],
    shade: [0.3, 0.05, 60, 0.2], shadow: [0.2, 0.02, 50], scrim: [0.22, 0.03, 50, 0.7],
  },
  own: blocks([0.8, 0.12, 245], [0.88, 0.19, 128], [0.2, 0.02, 50]),
};

// In the dark the borders are pale and the hard shadow takes a colour, or it would be lost.
const blacktop: BaseTone = {
  id: "blacktop",
  name: "Blacktop",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.19, 0.012, 290], surface: [0.25, 0.016, 290], sunken: [0.15, 0.01, 290],
    ink: [0.96, 0.022, 92], "ink-soft": [0.82, 0.03, 92], line: [0.56, 0.03, 290], edge: [0.96, 0.022, 92],
    "series-2": [0.78, 0.15, 350],
    shade: [0, 0, 0, 0.45], shadow: [0.66, 0.22, 300], scrim: [0.08, 0.01, 290, 0.82],
  },
  own: blocks([0.87, 0.19, 135], [0.8, 0.15, 352], [0.18, 0.035, 290]),
};

const cobalt: BaseTone = {
  id: "cobalt",
  name: "Cobalt",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.39, 0.2, 266], surface: [0.34, 0.175, 266], sunken: [0.3, 0.15, 266],
    ink: [0.98, 0.012, 95], "ink-soft": [0.9, 0.035, 250], line: [0.66, 0.11, 262], edge: [0.98, 0.012, 95],
    "series-2": [0.82, 0.13, 15],
    shade: [0, 0, 0, 0.35], shadow: [0.14, 0.04, 270], scrim: [0.15, 0.08, 266, 0.8],
  },
  own: blocks([0.87, 0.16, 88], [0.8, 0.13, 12], [0.17, 0.04, 270]),
};

const archivo = '"Archivo Black", "Archivo Black Fallback", "Arial Black", sans-serif';
const dm = '"DM Sans", "DM Sans Fallback", "Segoe UI", sans-serif';
const bungee = '"Bungee", "Bungee Fallback", "Arial Black", sans-serif';
const rubik = '"Rubik", "Rubik Fallback", "Segoe UI", sans-serif';
const mega = '"Lexend Mega", "Lexend Mega Fallback", "Arial Black", sans-serif';
const lexend = '"Lexend", "Lexend Fallback", "Segoe UI", sans-serif';

const sizes = {
  "text-heading": "1.375rem", "text-lead": "1.25rem", "text-body": "1.0625rem", "text-small": "0.875rem",
  "leading-body": "1.5", "weight-body": "500", "weight-strong": "700",
};

export const theme: Theme = {
  slug: "neobrutalism",
  order: 9,
  name: "Neobrutalism",
  otherNames: ["Neubrutalism", "Neo-brutalism", "Brutalist web", "Memphis"],
  mood: "bold",
  traits: ["blocks", "border", "thick", "shadow", "hard shadow", "flat", "loud", "sticker", "playful", "contrast"],
  goodFor: ["marketing", "commerce", "events", "product"],
  summary: "Heavy blocks, thick borders, hard shadows, and a page that shoves back when you push it.",
  accent: [0.68, 0.21, 33],
  baseTones: [spearmint, butcher, blacktop, cobalt],
  types: [
    {
      id: "shout",
      name: "Shout",
      families: ["Archivo Black", "DM Sans"],
      tokens: {
        ...sizes,
        "font-display": archivo, "font-body": dm,
        "text-display": "clamp(3rem, 8.6vw, 7.75rem)", "text-title": "clamp(2rem, 4.6vw, 3.75rem)",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1", "tracking-display": "-0.02em",
      },
    },
    {
      id: "signpainter",
      name: "Signboard",
      families: ["Bungee", "Rubik"],
      tokens: {
        ...sizes,
        "font-display": bungee, "font-body": rubik,
        "text-display": "clamp(2.75rem, 7.8vw, 7rem)", "text-title": "clamp(1.75rem, 4.2vw, 3.375rem)",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.05", "tracking-display": "0em",
      },
    },
    {
      id: "wide",
      name: "Wide load",
      families: ["Lexend Mega", "Lexend"],
      tokens: {
        ...sizes,
        "font-display": mega, "font-body": lexend,
        "text-display": "clamp(2.25rem, 6.4vw, 5.75rem)", "text-title": "clamp(1.5rem, 3.4vw, 2.75rem)",
        "weight-display": "800", "weight-heading": "700", "leading-display": "1.08", "tracking-display": "-0.06em",
      },
    },
  ],
  corners: [
    { id: "cut", name: "Sawn", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "62rem" } },
    { id: "sanded", name: "Sanded", tokens: { "radius-control": "0.3125rem", "radius-card": "0.5rem", "radius-large": "0.75rem", "radius-pill": "62rem" } },
    { id: "chunky", name: "Chunky", tokens: { "radius-control": "0.875rem", "radius-card": "1.25rem", "radius-large": "1.75rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "stacked", name: "Stacked", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.125rem", "space-lg": "1.75rem", "space-xl": "3rem", "space-2xl": "4.5rem", "space-section": "clamp(4rem, 8vw, 7rem)", "control-height": "3.25rem" } },
    { id: "spread", name: "Spread out", tokens: { "space-xs": "0.5rem", "space-sm": "1rem", "space-md": "1.5rem", "space-lg": "2.25rem", "space-xl": "4rem", "space-2xl": "6rem", "space-section": "clamp(5.5rem, 11vw, 10rem)", "control-height": "3.625rem" } },
    { id: "jammed", name: "Jammed", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.25rem", "space-xl": "2rem", "space-2xl": "3rem", "space-section": "clamp(2.75rem, 5vw, 4.5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "thud", name: "Thud", tokens: { "duration-press": "40ms", "duration-quick": "90ms", "duration-move": "320ms", "duration-scene": "700ms", "duration-hold": "1800ms", "ease-out": "cubic-bezier(0.15, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.25, 1.9, 0.45, 1)" } },
    { id: "rubber", name: "Rubber", tokens: { "duration-press": "80ms", "duration-quick": "160ms", "duration-move": "560ms", "duration-scene": "1100ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.3, 1.2, 0.4, 1)", "ease-spring": "cubic-bezier(0.3, 2.6, 0.45, 0.8)" } },
    { id: "clunk", name: "Clunk", tokens: { "duration-press": "0ms", "duration-quick": "120ms", "duration-move": "360ms", "duration-scene": "900ms", "duration-hold": "1600ms", "ease-out": "steps(3, end)", "ease-spring": "steps(4, end)" } },
  ],
  tokens: {
    "border-width": "3px",
    "layout-width": "78rem",
    "layout-side": "15rem",
    // How far a block stands off what it lies on, and so how far it sinks when pushed.
    "neobrutalism-drop": "0.375rem",
    "shadow-control": "var(--neobrutalism-drop) var(--neobrutalism-drop) 0 0 var(--color-shadow)",
    "shadow-raised": "var(--neobrutalism-drop) var(--neobrutalism-drop) 0 0 var(--color-shadow)",
    "shadow-floating": "calc(var(--neobrutalism-drop) * 2) calc(var(--neobrutalism-drop) * 2) 0 0 var(--color-shadow)",
    "shadow-sunken": "inset 4px 4px 0 0 var(--color-shade)",
    "shadow-pressed": "0 0 0 0 var(--color-shadow)",
  },
  locks: {},
};
