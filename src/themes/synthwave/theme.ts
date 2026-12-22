// Synthwave: a drive at night toward a horizon. Sky, a sliced sun, a range drawn in light, and a
// floor of lines running to meet the car. Neon is spent sparingly, one tube to a job: the accent
// for what may be pressed, the second tube for what is measured, the sun for what is setting.
import type { BaseTone, Theme } from "../../engine/types";

type Colour = [number, number, number, number?];

/** The scene: the sky from its top to the horizon, the sun from its crown to its foot, the lines
    of the floor, the floor itself, the range and the stars. */
const scene = (sky: Colour, dusk: Colour, sun: Colour, flare: Colour, grid: Colour, floor: Colour, hill: Colour, star: Colour) => ({
  "synthwave-sky": sky,
  "synthwave-dusk": dusk,
  "synthwave-sun": sun,
  "synthwave-flare": flare,
  "synthwave-grid": grid,
  "synthwave-floor": floor,
  "synthwave-hill": hill,
  "synthwave-star": star,
});

const onLight = {
  positive: [0.38, 0.1, 160], "positive-soft": [0.93, 0.055, 160],
  caution: [0.42, 0.09, 58], "caution-soft": [0.93, 0.075, 88],
  info: [0.4, 0.14, 262], "info-soft": [0.93, 0.035, 245],
  danger: [0.42, 0.17, 20], "danger-soft": [0.93, 0.04, 18],
  highlight: [1, 0, 0, 0.7],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.88, 0.15, 165], "positive-soft": [0.3, 0.07, 175],
  caution: [0.9, 0.13, 92], "caution-soft": [0.33, 0.07, 75],
  info: [0.86, 0.1, 230], "info-soft": [0.31, 0.09, 260],
  danger: [0.84, 0.11, 25], "danger-soft": [0.31, 0.1, 15],
  highlight: [1, 0, 0, 0.12],
} satisfies Partial<BaseTone["colours"]>;

const midnight: BaseTone = {
  id: "midnight",
  name: "Midnight",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.14, 0.065, 292], surface: [0.2, 0.08, 292], sunken: [0.11, 0.055, 292],
    ink: [0.965, 0.015, 300], "ink-soft": [0.83, 0.055, 300], line: [0.35, 0.1, 292], edge: [0.66, 0.17, 292],
    "series-2": [0.85, 0.14, 205],
    shade: [0.05, 0.05, 292, 0.5], shadow: [0.03, 0.05, 292, 0.72], scrim: [0.08, 0.05, 292, 0.84],
  },
  own: scene([0.13, 0.07, 280], [0.4, 0.18, 322], [0.9, 0.17, 95], [0.66, 0.23, 15], [0.68, 0.25, 340], [0.12, 0.06, 292], [0.85, 0.14, 205], [0.95, 0.02, 260, 0.9]),
};

const ultraviolet: BaseTone = {
  id: "ultraviolet",
  name: "Ultraviolet",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.23, 0.13, 295], surface: [0.28, 0.135, 295], sunken: [0.19, 0.11, 295],
    ink: [0.975, 0.02, 320], "ink-soft": [0.88, 0.06, 315], line: [0.42, 0.16, 296], edge: [0.74, 0.15, 308],
    "series-2": [0.88, 0.13, 195],
    shade: [0.08, 0.08, 295, 0.46], shadow: [0.06, 0.08, 295, 0.66], scrim: [0.12, 0.09, 295, 0.84],
  },
  own: scene([0.19, 0.13, 290], [0.45, 0.21, 355], [0.93, 0.15, 100], [0.68, 0.24, 2], [0.82, 0.15, 205], [0.17, 0.1, 295], [0.76, 0.22, 340], [0.96, 0.02, 200, 0.9]),
};

const chrome: BaseTone = {
  id: "chrome-dawn",
  name: "Chrome dawn",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.945, 0.028, 65], surface: [0.988, 0.01, 80], sunken: [0.908, 0.042, 55],
    ink: [0.23, 0.1, 292], "ink-soft": [0.39, 0.11, 300], line: [0.85, 0.05, 40], edge: [0.52, 0.16, 310],
    "series-2": [0.51, 0.11, 228],
    shade: [0.4, 0.1, 310, 0.16], shadow: [0.38, 0.13, 310, 0.3], scrim: [0.3, 0.1, 300, 0.6],
  },
  own: scene([0.83, 0.07, 290], [0.92, 0.075, 55], [0.91, 0.16, 92], [0.7, 0.21, 12], [0.56, 0.22, 325], [0.9, 0.045, 320], [0.45, 0.16, 290], [1, 0, 0, 0.75]),
};

const pool: BaseTone = {
  id: "pool-day",
  name: "Pool day",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.945, 0.035, 195], surface: [0.99, 0.008, 200], sunken: [0.9, 0.055, 205],
    ink: [0.25, 0.09, 268], "ink-soft": [0.4, 0.1, 270], line: [0.85, 0.06, 210], edge: [0.5, 0.13, 265],
    "series-2": [0.5, 0.18, 305],
    shade: [0.4, 0.1, 260, 0.16], shadow: [0.38, 0.12, 260, 0.3], scrim: [0.3, 0.09, 265, 0.6],
  },
  own: scene([0.84, 0.09, 225], [0.94, 0.05, 345], [0.93, 0.14, 98], [0.73, 0.18, 40], [0.55, 0.14, 232], [0.9, 0.06, 200], [0.46, 0.13, 265], [1, 0, 0, 0.8]),
};

const orbitron = '"Orbitron", "Orbitron Fallback", "Segoe UI", sans-serif';
const outfit = '"Outfit", "Outfit Fallback", "Segoe UI", sans-serif';
const monoton = '"Monoton", "Monoton Fallback", "Segoe UI", sans-serif';
const exo = '"Exo 2", "Exo 2 Fallback", "Segoe UI", sans-serif';
const racing = '"Racing Sans One", "Racing Sans One Fallback", Impact, sans-serif';
const rajdhani = '"Rajdhani", "Rajdhani Fallback", "Segoe UI", sans-serif';

const sizes = { "weight-strong": "700" };

export const theme: Theme = {
  slug: "synthwave",
  order: 14,
  name: "Synthwave",
  otherNames: ["Outrun", "Retrowave", "Neon eighties"],
  mood: "retro",
  traits: ["neon", "sunset", "grid", "horizon", "night", "retro", "eighties", "glow", "drive", "radio"],
  goodFor: ["marketing", "events", "product"],
  summary: "A night drive toward a setting sun, with a horizon that answers the wheel.",
  accent: [0.66, 0.26, 355],
  baseTones: [midnight, ultraviolet, chrome, pool],
  types: [
    {
      id: "outrun",
      name: "Chrome and grid",
      families: ["Orbitron", "Outfit"],
      tokens: {
        ...sizes,
        "font-display": orbitron, "font-body": outfit, "synthwave-font-sign": orbitron,
        "text-display": "clamp(2.5rem, 6vw, 5.25rem)", "text-title": "clamp(1.625rem, 3.2vw, 2.75rem)", "text-heading": "1.25rem",
        "text-lead": "1.25rem", "text-body": "1.0625rem", "text-small": "0.875rem",
        "weight-body": "400", "weight-display": "800", "weight-heading": "700", "leading-body": "1.55", "leading-display": "1.1", "tracking-display": "0.01em",
      },
    },
    {
      id: "tube",
      name: "Bent tube",
      families: ["Monoton", "Exo 2"],
      tokens: {
        ...sizes,
        "font-display": monoton, "font-body": exo, "synthwave-font-sign": exo,
        "text-display": "clamp(2.5rem, 6.4vw, 5.5rem)", "text-title": "clamp(2.125rem, 4.2vw, 3.25rem)", "text-heading": "1.375rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem",
        "weight-body": "400", "weight-display": "400", "weight-heading": "400", "leading-body": "1.6", "leading-display": "1.2", "tracking-display": "0em",
      },
    },
    {
      id: "speedway",
      name: "Speedway",
      families: ["Racing Sans One", "Rajdhani"],
      tokens: {
        ...sizes,
        "font-display": racing, "font-body": rajdhani, "synthwave-font-sign": racing,
        "text-display": "clamp(3rem, 7.6vw, 6rem)", "text-title": "clamp(2rem, 3.8vw, 3.25rem)", "text-heading": "1.5rem",
        "text-lead": "1.375rem", "text-body": "1.1875rem", "text-small": "1rem",
        "weight-body": "500", "weight-display": "400", "weight-heading": "400", "leading-body": "1.45", "leading-display": "1.02", "tracking-display": "0.005em",
      },
    },
  ],
  corners: [
    { id: "chassis", name: "Chassis", tokens: { "radius-control": "0.125rem", "radius-card": "0.25rem", "radius-large": "0.375rem", "radius-pill": "62rem" } },
    { id: "dashboard", name: "Dashboard", tokens: { "radius-control": "0.625rem", "radius-card": "1rem", "radius-large": "1.5rem", "radius-pill": "62rem" } },
    { id: "capsule", name: "Capsule", tokens: { "radius-control": "1.5rem", "radius-card": "1.875rem", "radius-large": "2.5rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "cruise", name: "Cruise", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.5rem", "space-xl": "2.5rem", "space-2xl": "4rem", "space-section": "clamp(5rem, 11vw, 9rem)", "control-height": "2.875rem" } },
    { id: "open-road", name: "Open road", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2rem", "space-xl": "3.25rem", "space-2xl": "5.25rem", "space-section": "clamp(7rem, 15vw, 12rem)", "control-height": "3.25rem" } },
    { id: "rush-hour", name: "Rush hour", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.125rem", "space-xl": "1.75rem", "space-2xl": "2.75rem", "space-section": "clamp(3rem, 6vw, 5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "cruise", name: "Cruising", tokens: { "duration-press": "110ms", "duration-quick": "240ms", "duration-move": "560ms", "duration-scene": "1100ms", "duration-hold": "2600ms", "ease-out": "cubic-bezier(0.22, 0.8, 0.24, 1)", "ease-spring": "cubic-bezier(0.34, 1.3, 0.64, 1)" } },
    { id: "turbo", name: "Turbo", tokens: { "duration-press": "70ms", "duration-quick": "140ms", "duration-move": "320ms", "duration-scene": "650ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.2, 1)", "ease-spring": "cubic-bezier(0.3, 1.2, 0.6, 1)" } },
    { id: "slow-night", name: "Slow night", tokens: { "duration-press": "170ms", "duration-quick": "380ms", "duration-move": "900ms", "duration-scene": "1900ms", "duration-hold": "3600ms", "ease-out": "cubic-bezier(0.3, 0.6, 0.2, 1)", "ease-spring": "cubic-bezier(0.34, 1.45, 0.6, 1)" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "72rem",
    "layout-side": "15rem",
    // Light from a tube: a soft glow of the accent close in, and a long fall of shadow.
    "shadow-control": "0 0 0.75rem -0.25rem var(--color-accent)",
    "shadow-raised": "0 1.25rem 2.5rem -1.5rem var(--color-shadow)",
    "shadow-floating": "0 0 1.5rem -0.5rem var(--color-accent), 0 2rem 3.5rem -1.5rem var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 8px var(--color-shade)",
    "shadow-pressed": "inset 0 0 0.875rem var(--color-shade)",
  },
  locks: {},
};
