// Toy World: a place to learn by going around a small planet. Each palette is a world of its
// own, with its sky, its weather, its ground, and what grows there; its night is its own too.
import type { Oklch } from "../../engine/colour";
import type { Colours, Pair, Palette, Theme } from "../../engine/types";

/** The colours of status on a light toy box, and on a dark one. */
const STATUS = {
  light: {
    positive: [0.46, 0.11, 150], "positive-soft": [0.93, 0.07, 150],
    caution: [0.46, 0.09, 65], "caution-soft": [0.93, 0.09, 90],
    danger: [0.5, 0.17, 27], "danger-soft": [0.93, 0.045, 25],
  },
  dark: {
    positive: [0.82, 0.13, 150], "positive-soft": [0.32, 0.06, 150],
    caution: [0.85, 0.13, 85], "caution-soft": [0.33, 0.06, 75],
    danger: [0.78, 0.13, 28], "danger-soft": [0.32, 0.08, 25],
  },
} satisfies Record<string, Partial<Colours>>;

/** The box a world comes in: moulded pieces of one pale tint, words and outlines in a deep ink. */
const box = (hue: number, chroma: number, ink: number, accent: Oklch): Colours => ({
  ...STATUS.light,
  ground: [0.96, chroma, hue], surface: [0.985, chroma * 0.6, hue], sunken: [0.92, chroma * 1.3, hue],
  ink: [0.25, 0.045, ink], "ink-soft": [0.43, 0.045, ink], line: [0.85, chroma * 1.6, hue], edge: [0.52, 0.05, ink],
  accent, shadow: [0.25, 0.045, ink, 0.24], scrim: [0.25, 0.05, ink, 0.46],
});

/** The same box at night. */
const nightBox: Colours = {
  ...STATUS.dark,
  ground: [0.22, 0.045, 278], surface: [0.28, 0.05, 280], sunken: [0.17, 0.04, 275],
  ink: [0.95, 0.025, 90], "ink-soft": [0.79, 0.035, 280], line: [0.38, 0.055, 280], edge: [0.66, 0.05, 280],
  accent: [0.8, 0.135, 72], shadow: [0.08, 0.04, 278, 0.6], scrim: [0.12, 0.045, 278, 0.7],
};

/** What a world is made of, in the order the scene's atlas holds it. */
const WORLD = ["sky", "haze", "land", "meadow", "sand", "sea", "deep", "foam", "rock", "snow", "leaf", "pine", "wood", "wall", "roof", "slate", "petal", "gold", "skin", "cloud", "lamp", "night", "outline", "sunlight", "shade", "night-sky", "night-haze"] as const;
type World = Record<(typeof WORLD)[number], string>;

const world = (colours: World): Record<string, string> =>
  Object.fromEntries(WORLD.map((name) => [`toy-world-${name}`, `oklch(${colours[name]})`]));

const palettes: Palette[] = [
  {
    id: "spring",
    name: "Spring morning",
    tone: "light",
    colours: box(90, 0.03, 280, [0.72, 0.16, 30]),
    own: world({
      sky: "0.88 0.06 225", haze: "0.955 0.035 200", land: "0.76 0.145 145", meadow: "0.835 0.14 125", sand: "0.9 0.07 82",
      sea: "0.74 0.11 214", deep: "0.64 0.12 236", foam: "0.96 0.03 205", rock: "0.71 0.04 295", snow: "0.97 0.012 240",
      leaf: "0.66 0.15 150", pine: "0.55 0.1 172", wood: "0.58 0.09 52", wall: "0.95 0.04 80", roof: "0.67 0.17 32",
      slate: "0.62 0.11 258", petal: "0.73 0.17 355", gold: "0.84 0.155 82", skin: "0.78 0.085 52", cloud: "0.985 0.01 235",
      lamp: "0.9 0.14 85", night: "0.5 0.11 278", outline: "0.25 0.04 280",
      sunlight: "0.995 0.007 85", shade: "0.866 0.043 291", "night-sky": "0.82 0.07 295", "night-haze": "0.9 0.06 55",
    }),
  },
  {
    id: "harvest",
    name: "Autumn harbour",
    tone: "light",
    colours: box(75, 0.035, 45, [0.72, 0.16, 55]),
    own: world({
      sky: "0.885 0.05 55", haze: "0.95 0.038 80", land: "0.76 0.11 98", meadow: "0.81 0.13 85", sand: "0.89 0.06 70",
      sea: "0.66 0.08 196", deep: "0.55 0.085 215", foam: "0.95 0.025 190", rock: "0.62 0.035 40", snow: "0.95 0.02 70",
      leaf: "0.7 0.16 52", pine: "0.55 0.13 34", wood: "0.5 0.08 45", wall: "0.93 0.045 75", roof: "0.57 0.14 27",
      slate: "0.55 0.075 205", petal: "0.64 0.18 28", gold: "0.83 0.15 78", skin: "0.77 0.085 50", cloud: "0.97 0.022 75",
      lamp: "0.88 0.15 75", night: "0.48 0.1 300", outline: "0.25 0.05 40",
      sunlight: "0.975 0.03 75", shade: "0.835 0.06 322", "night-sky": "0.82 0.075 320", "night-haze": "0.9 0.08 55",
    }),
  },
  {
    id: "frost",
    name: "First snow",
    tone: "light",
    colours: box(285, 0.012, 275, [0.68, 0.17, 15]),
    own: world({
      sky: "0.85 0.05 285", haze: "0.94 0.03 320", land: "0.945 0.014 240", meadow: "0.895 0.033 228", sand: "0.83 0.035 65",
      sea: "0.69 0.095 238", deep: "0.56 0.11 256", foam: "0.97 0.02 230", rock: "0.62 0.035 272", snow: "0.995 0.004 240",
      leaf: "0.62 0.07 190", pine: "0.46 0.075 182", wood: "0.5 0.07 40", wall: "0.9 0.05 55", roof: "0.6 0.185 25",
      slate: "0.52 0.09 265", petal: "0.68 0.17 12", gold: "0.83 0.14 80", skin: "0.77 0.08 45", cloud: "0.965 0.018 290",
      lamp: "0.89 0.14 75", night: "0.55 0.12 272", outline: "0.27 0.055 275",
      sunlight: "0.99 0.008 230", shade: "0.85 0.06 265", "night-sky": "0.82 0.06 285", "night-haze": "0.91 0.045 350",
    }),
  },
  {
    id: "dune",
    name: "Desert noon",
    tone: "light",
    colours: box(70, 0.04, 30, [0.7, 0.12, 195]),
    own: world({
      sky: "0.885 0.065 190", haze: "0.95 0.05 90", land: "0.84 0.095 75", meadow: "0.77 0.12 55", sand: "0.92 0.055 85",
      sea: "0.72 0.115 185", deep: "0.6 0.105 202", foam: "0.96 0.035 180", rock: "0.64 0.11 35", snow: "0.95 0.03 65",
      leaf: "0.67 0.13 142", pine: "0.55 0.1 152", wood: "0.52 0.085 40", wall: "0.91 0.065 65", roof: "0.63 0.15 32",
      slate: "0.6 0.11 196", petal: "0.66 0.2 352", gold: "0.83 0.16 78", skin: "0.72 0.095 48", cloud: "0.98 0.025 80",
      lamp: "0.89 0.15 80", night: "0.48 0.12 290", outline: "0.27 0.06 25",
      sunlight: "0.985 0.025 85", shade: "0.84 0.065 312", "night-sky": "0.82 0.085 330", "night-haze": "0.9 0.085 60",
    }),
  },
  {
    id: "lantern",
    name: "Lantern night",
    tone: "dark",
    colours: nightBox,
    own: world({
      sky: "0.34 0.08 305", haze: "0.47 0.095 45", land: "0.68 0.095 172", meadow: "0.74 0.1 155", sand: "0.8 0.055 82",
      sea: "0.56 0.095 242", deep: "0.45 0.1 262", foam: "0.82 0.05 225", rock: "0.58 0.045 290", snow: "0.9 0.02 250",
      leaf: "0.58 0.095 178", pine: "0.46 0.075 205", wood: "0.5 0.075 45", wall: "0.86 0.045 80", roof: "0.63 0.16 30",
      slate: "0.52 0.11 275", petal: "0.72 0.16 340", gold: "0.84 0.14 80", skin: "0.74 0.08 50", cloud: "0.62 0.055 285",
      lamp: "0.91 0.15 82", night: "0.56 0.12 280", outline: "0.16 0.045 280",
      sunlight: "0.89 0.085 62", shade: "0.73 0.09 296", "night-sky": "0.23 0.065 275", "night-haze": "0.34 0.085 292",
    }),
  },
];

/** Thick, round letters for headings over a plain, friendly text face. */
const pair = (id: string, name: string, heading: string, text: string, generic: "serif" | "sans-serif", more: Record<string, string> = {}): Pair => ({
  id,
  name,
  heading,
  text,
  tokens: {
    "font-display": `"${heading}", "${heading} Fallback", ${generic}`,
    "font-body": `"${text}", "${text} Fallback", sans-serif`,
    "weight-display": "400",
    "weight-heading": "400",
    "weight-body": "500",
    "weight-strong": "700",
    "leading-display": "1",
    "leading-body": "1.5",
    "tracking-display": "-0.005em",
    ...more,
  },
});

/** The side of a piece, seen below it, in the outline's ink. */
const side = (depth: string) => `0 ${depth} 0 var(--toy-world-outline)`;

export const theme: Theme = {
  slug: "toy-world",
  name: "Toy World",
  otherNames: ["low poly", "diorama", "planet"],
  order: 2,
  mood: "playful",
  kinds: ["learning", "media"],
  traits: ["3D", "light", "planet", "toy", "illustrated", "outlines", "day and night", "scroll camera", "playful", "rounded"],
  application: "A small planet to learn by going around",
  turn: 0.5,
  dark: "ink",
  palettes,
  pairs: [
    pair("bun", "Bun", "Bagel Fat One", "Figtree", "sans-serif"),
    pair("lolly", "Lolly", "Lilita One", "Nunito", "sans-serif", { "weight-body": "600", "weight-strong": "800", "tracking-display": "0em" }),
    pair("block", "Block", "Dela Gothic One", "Outfit", "sans-serif", { "weight-body": "400", "weight-strong": "600", "leading-display": "1.08", "tracking-display": "-0.02em", "text-display": "clamp(2.25rem, 4.3vw, 4.25rem)" }),
    pair("story", "Story", "Young Serif", "Rubik", "serif", { "weight-body": "400", "weight-strong": "600", "leading-display": "1.04", "tracking-display": "-0.015em" }),
    pair("chalk", "Chalk", "Grandstander", "DM Sans", "sans-serif", { "weight-display": "800", "weight-heading": "700", "leading-display": "1.02" }),
  ],
  tokens: {
    "text-display": "clamp(2.625rem, 5.4vw, 5.25rem)",
    "text-title": "clamp(1.875rem, 3vw, 2.75rem)",
    "text-heading": "1.375rem",
    "text-lead": "1.1875rem",
    "text-body": "1rem",
    "text-small": "0.875rem",
    "radius-control": "16px",
    "radius-card": "24px",
    "radius-large": "32px",
    "radius-pill": "999px",
    "border-width": "3px",
    "space-xs": "4px",
    "space-sm": "8px",
    "space-md": "16px",
    "space-lg": "24px",
    "space-xl": "40px",
    "space-2xl": "64px",
    "space-section": "clamp(80px, 10vw, 152px)",
    "control-height": "52px",
    "layout-width": "1200px",
    "layout-side": "clamp(20px, 6.4vw, 96px)",
    "shadow-control": side("4px"),
    "shadow-raised": `${side("6px")}, 0 18px 28px -12px var(--color-shadow)`,
    "shadow-floating": `${side("8px")}, 0 34px 56px -18px var(--color-shadow)`,
    "shadow-sunken": "inset 0 4px 0 var(--color-shadow)",
    "shadow-pressed": side("1px"),
    "duration-press": "160ms",
    "duration-quick": "400ms",
    "duration-move": "750ms",
    "duration-scene": "1400ms",
    "duration-hold": "4000ms",
    "ease-out": "cubic-bezier(0.35, 0.3, 0.1, 1)",
    "ease-spring": "cubic-bezier(0.36, 0.3, 0.3, 1.24)",
  },
  // The planet turns a little and the sun goes on towards evening, and both come back. The
  // train, the clouds, and the water come round in the same time (LOOP in scene.js).
  loop: {
    seconds: 8,
    values: [
      { selector: "[data-scene]", attribute: "data-turn", to: 0.42 },
      { selector: "[data-scene]", attribute: "data-hour", to: 0.56 },
    ],
  },
  // What a measuring run presses on the dashboard: a turn to a place, the list beside it, and back.
  dashboardRun: { point: ".desk .view", press: ['.desk .sign[data-pin="observatory"]', "#tab-lessons", "#tab-world", '.desk .sign[data-pin="meadow"]'] },
};
