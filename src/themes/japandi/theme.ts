// Japandi: a quiet house of wood, clay, and paper. Places are told apart by tone and space,
// never by a line; window light drifts across the page as the day is read.
import type { BaseTone, Theme } from "../../engine/types";

const onLight = {
  positive: [0.4, 0.08, 145], "positive-soft": [0.9, 0.04, 140],
  caution: [0.42, 0.08, 70], "caution-soft": [0.91, 0.055, 85],
  info: [0.4, 0.06, 240], "info-soft": [0.9, 0.025, 235],
  danger: [0.4, 0.13, 30], "danger-soft": [0.9, 0.04, 35],
  "series-2": [0.45, 0.05, 130],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.8, 0.09, 145], "positive-soft": [0.32, 0.035, 145],
  caution: [0.83, 0.09, 80], "caution-soft": [0.33, 0.04, 75],
  info: [0.8, 0.06, 235], "info-soft": [0.32, 0.03, 240],
  danger: [0.78, 0.1, 35], "danger-soft": [0.32, 0.06, 32],
  "series-2": [0.76, 0.07, 130],
  highlight: [0.9, 0.03, 80, 0.16],
} satisfies Partial<BaseTone["colours"]>;

/** A tone's materials: the wood, the clay, the stone, the light through the window, its shadow, and a lit lantern's two warmths. */
const house = (
  wood: [number, number, number],
  clay: [number, number, number],
  stone: [number, number, number],
  light: [number, number, number, number],
  shadow: [number, number, number, number],
) => ({
  "japandi-wood": wood, "japandi-clay": clay, "japandi-stone": stone, "japandi-light": light, "japandi-shadow": shadow,
  // Lamplight is the same on any mat: warmest at the flame, deeper at the paper's edge.
  "japandi-flame": [0.94, 0.1, 85] as [number, number, number],
  "japandi-ember": [0.76, 0.13, 58] as [number, number, number],
});

const washi: BaseTone = {
  id: "washi",
  name: "Washi paper",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.945, 0.011, 85], surface: [0.975, 0.007, 85], sunken: [0.905, 0.02, 80],
    ink: [0.27, 0.018, 60], "ink-soft": [0.45, 0.026, 60], line: [0.84, 0.022, 78], edge: [0.55, 0.035, 65],
    shade: [0.45, 0.05, 60, 0.18], shadow: [0.35, 0.05, 55, 0.3], scrim: [0.25, 0.02, 60, 0.5],
  },
  own: house([0.82, 0.055, 68], [0.72, 0.075, 48], [0.62, 0.012, 70], [0.99, 0.04, 85, 0.75], [0.45, 0.04, 60, 0.13]),
};

const clayTone: BaseTone = {
  id: "clay",
  name: "Fired clay",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.875, 0.032, 58], surface: [0.925, 0.023, 66], sunken: [0.835, 0.042, 52],
    ink: [0.25, 0.03, 45], "ink-soft": [0.4, 0.045, 45], line: [0.76, 0.045, 52], edge: [0.49, 0.055, 45],
    shade: [0.4, 0.07, 45, 0.2], shadow: [0.3, 0.07, 40, 0.32], scrim: [0.2, 0.03, 45, 0.55],
    "series-2": [0.42, 0.05, 140],
  },
  own: house([0.73, 0.075, 55], [0.62, 0.095, 40], [0.56, 0.02, 50], [0.97, 0.05, 75, 0.7], [0.4, 0.07, 40, 0.16]),
};

const sumi: BaseTone = {
  id: "sumi",
  name: "Sumi ink",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.215, 0.006, 65], surface: [0.265, 0.008, 65], sunken: [0.175, 0.005, 65],
    ink: [0.93, 0.012, 85], "ink-soft": [0.74, 0.018, 75], line: [0.35, 0.012, 70], edge: [0.62, 0.025, 70],
    shade: [0, 0, 0, 0.45], shadow: [0, 0, 0, 0.6], scrim: [0.08, 0.005, 60, 0.7],
  },
  own: house([0.34, 0.035, 62], [0.42, 0.055, 45], [0.5, 0.01, 70], [0.85, 0.06, 75, 0.13], [0.05, 0.01, 60, 0.32]),
};

const moss: BaseTone = {
  id: "moss",
  name: "Moss garden",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.265, 0.022, 128], surface: [0.315, 0.026, 126], sunken: [0.225, 0.02, 130],
    ink: [0.95, 0.018, 95], "ink-soft": [0.8, 0.028, 105], line: [0.42, 0.03, 125], edge: [0.68, 0.035, 115],
    shade: [0.08, 0.02, 130, 0.45], shadow: [0.07, 0.02, 130, 0.6], scrim: [0.1, 0.015, 130, 0.68],
  },
  own: house([0.4, 0.045, 75], [0.46, 0.06, 55], [0.55, 0.018, 115], [0.92, 0.07, 95, 0.12], [0.08, 0.02, 130, 0.32]),
};

const kaku = '"Zen Kaku Gothic New", "Zen Kaku Gothic New Fallback", "Hiragino Sans", sans-serif';
const figtree = '"Figtree", "Figtree Fallback", "Avenir Next", sans-serif';
const dm = '"DM Sans", "DM Sans Fallback", "Helvetica Neue", sans-serif';
/** The rare accent: a seal, a room's name, a number of nights. */
const mincho = '"Shippori Mincho", "Shippori Mincho Fallback", "Hiragino Mincho ProN", serif';

/** Wide, calm settings: large light headlines, open leading, little weight. */
const sizes = { "japandi-font-accent": mincho, "leading-display": "1.15", "leading-body": "1.75", "weight-body": "400", "weight-strong": "700" };

export const theme: Theme = {
  slug: "japandi",
  order: 10,
  name: "Japandi",
  otherNames: ["Japanese Scandinavian", "Wabi-sabi", "Scandi-Japanese", "Zen minimal", "Warm minimalism"],
  mood: "calm",
  traits: ["wood", "clay", "paper", "stone", "warm", "muted", "tonal", "quiet", "minimal", "natural", "soft-light"],
  goodFor: ["commerce", "marketing", "portfolio"],
  summary: "A quiet house of wood, clay, and paper, where the light moves as you read.",
  accent: [0.55, 0.11, 40],
  baseTones: [washi, clayTone, sumi, moss],
  types: [
    {
      id: "kaku",
      name: "Kaku",
      families: ["Zen Kaku Gothic New"],
      tokens: {
        ...sizes,
        "font-display": kaku, "font-body": kaku,
        "text-display": "clamp(2.5rem, 5.8vw, 5rem)", "text-title": "clamp(1.625rem, 2.8vw, 2.5rem)", "text-heading": "1.25rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-display": "400", "weight-heading": "400", "tracking-display": "0.01em",
      },
    },
    {
      id: "nordic",
      name: "Nordic",
      families: ["Figtree"],
      tokens: {
        ...sizes,
        "font-display": figtree, "font-body": figtree,
        "text-display": "clamp(2.75rem, 5.4vw, 4.75rem)", "text-title": "clamp(1.75rem, 3vw, 2.75rem)", "text-heading": "1.3125rem",
        "text-lead": "1.25rem", "text-body": "1.0625rem", "text-small": "0.9375rem",
        "weight-display": "300", "weight-heading": "400", "tracking-display": "-0.02em",
      },
    },
    {
      id: "plain",
      name: "Plain",
      families: ["DM Sans"],
      tokens: {
        ...sizes,
        "font-display": dm, "font-body": dm,
        "text-display": "clamp(2.5rem, 5.6vw, 4.75rem)", "text-title": "clamp(1.625rem, 2.6vw, 2.25rem)", "text-heading": "1.1875rem",
        "text-lead": "1.125rem", "text-body": "0.9375rem", "text-small": "0.8125rem",
        "weight-display": "500", "weight-heading": "500", "tracking-display": "-0.025em",
      },
    },
  ],
  corners: [
    { id: "soft", name: "Soft", tokens: { "radius-control": "0.375rem", "radius-card": "0.5rem", "radius-large": "0.75rem", "radius-pill": "62rem" } },
    { id: "pebble", name: "Pebble", tokens: { "radius-control": "1.25rem", "radius-card": "1.75rem", "radius-large": "2.5rem", "radius-pill": "62rem" } },
    { id: "joinery", name: "Joinery", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "airy", name: "Airy", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2rem", "space-xl": "3.25rem", "space-2xl": "5.5rem", "space-section": "clamp(5rem, 11vw, 9rem)", "control-height": "3rem" } },
    { id: "close", name: "Close", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.25rem", "space-2xl": "3.5rem", "space-section": "clamp(3rem, 6vw, 5rem)", "control-height": "2.875rem" } },
    { id: "vast", name: "Vast", tokens: { "space-xs": "0.5rem", "space-sm": "0.875rem", "space-md": "1.5rem", "space-lg": "2.5rem", "space-xl": "4.5rem", "space-2xl": "8rem", "space-section": "clamp(7rem, 15vw, 13rem)", "control-height": "3.25rem" } },
  ],
  motions: [
    { id: "slow", name: "Slow", tokens: { "duration-press": "120ms", "duration-quick": "260ms", "duration-move": "700ms", "duration-scene": "1400ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.22, 0.8, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.1, 0.35, 1)" } },
    { id: "slower", name: "Slower", tokens: { "duration-press": "160ms", "duration-quick": "360ms", "duration-move": "1100ms", "duration-scene": "2200ms", "duration-hold": "3200ms", "ease-out": "cubic-bezier(0.2, 0.7, 0.15, 1)", "ease-spring": "cubic-bezier(0.25, 1.05, 0.3, 1)" } },
    { id: "brief", name: "Brief", tokens: { "duration-press": "80ms", "duration-quick": "160ms", "duration-move": "420ms", "duration-scene": "800ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.25, 1, 0.5, 1)", "ease-spring": "cubic-bezier(0.25, 1, 0.5, 1)" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "76rem",
    "layout-side": "14rem",
    // Soft and near: things rest on a surface, they do not float over it.
    "shadow-control": "0 1px 0 var(--color-shade)",
    "shadow-raised": "0 1px 2px var(--color-shade), 0 0.75rem 1.5rem -1rem var(--color-shadow)",
    "shadow-floating": "0 2rem 4rem -2rem var(--color-shadow)",
    "shadow-sunken": "inset 0 1px 3px var(--color-shade)",
    "shadow-pressed": "inset 0 2px 4px var(--color-shade), inset 0 0 0 1px var(--color-shade)",
  },
  locks: {},
};
