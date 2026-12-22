// Scrapbook: a kitchen table of paper things. Torn pages, postcards, stamps, tickets, and tape,
// each lying a little askew on its own soft shadow. The loose pieces stay paper in every tone;
// what changes is the table under them, and the pages of the application.
import type { BaseTone, Theme } from "../../engine/types";

type Colour = [number, number, number, number?];

/** The loose things: their paper, the pen on it, the tape, the ruling, the stickers, and the grain
    and squares of what they lie on. Given by every tone, so a piece of paper reads on any table. */
const things = (paper: Colour, tape: Colour, grain: Colour, grid: Colour) => ({
  "scrapbook-paper": paper,
  "scrapbook-pen": [0.26, 0.045, 265] as Colour,
  "scrapbook-pen-soft": [0.42, 0.045, 265] as Colour,
  "scrapbook-tape": tape,
  "scrapbook-label": [0.9, 0.065, 92] as Colour,
  "scrapbook-rule": [0.8, 0.065, 240] as Colour,
  "scrapbook-margin": [0.68, 0.15, 22] as Colour,
  "scrapbook-peach": [0.84, 0.11, 45] as Colour,
  "scrapbook-aqua": [0.86, 0.085, 195] as Colour,
  "scrapbook-butter": [0.9, 0.13, 98] as Colour,
  "scrapbook-grain": grain,
  "scrapbook-grid": grid,
});

const onLight = {
  positive: [0.39, 0.1, 150], "positive-soft": [0.93, 0.055, 150],
  caution: [0.42, 0.085, 62], "caution-soft": [0.93, 0.075, 90],
  info: [0.4, 0.12, 258], "info-soft": [0.93, 0.035, 245],
  danger: [0.4, 0.15, 27], "danger-soft": [0.93, 0.04, 25],
  highlight: [1, 0, 0, 0.6],
} satisfies Partial<BaseTone["colours"]>;

const onDark = {
  positive: [0.86, 0.12, 150], "positive-soft": [0.33, 0.05, 150],
  caution: [0.88, 0.11, 88], "caution-soft": [0.35, 0.05, 85],
  info: [0.86, 0.07, 235], "info-soft": [0.33, 0.06, 252],
  danger: [0.84, 0.09, 25], "danger-soft": [0.33, 0.07, 22],
  highlight: [1, 0, 0, 0.1],
} satisfies Partial<BaseTone["colours"]>;

const kraft: BaseTone = {
  id: "kraft",
  name: "Kraft table",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.83, 0.052, 72], surface: [0.968, 0.017, 88], sunken: [0.905, 0.034, 80],
    ink: [0.24, 0.035, 50], "ink-soft": [0.37, 0.045, 52], line: [0.84, 0.035, 75], edge: [0.45, 0.05, 55],
    "series-2": [0.52, 0.1, 210],
    shade: [0.35, 0.05, 55, 0.2], shadow: [0.3, 0.05, 55, 0.42], scrim: [0.25, 0.04, 55, 0.62],
  },
  own: things([0.975, 0.015, 90], [0.88, 0.08, 95, 0.72], [0.4, 0.06, 60, 0.28], [1, 0, 0, 0]),
};

const mat: BaseTone = {
  id: "cutting-mat",
  name: "Cutting mat",
  tone: "light",
  colours: {
    ...onLight,
    ground: [0.86, 0.06, 165], surface: [0.975, 0.01, 105], sunken: [0.918, 0.035, 165],
    ink: [0.23, 0.045, 205], "ink-soft": [0.37, 0.055, 200], line: [0.86, 0.035, 170], edge: [0.45, 0.065, 185],
    "series-2": [0.52, 0.13, 300],
    shade: [0.35, 0.05, 200, 0.18], shadow: [0.3, 0.06, 200, 0.38], scrim: [0.25, 0.04, 200, 0.6],
  },
  own: things([0.985, 0.008, 100], [0.86, 0.09, 350, 0.62], [0.4, 0.07, 180, 0.12], [1, 0, 0, 0.65]),
};

const album: BaseTone = {
  id: "black-album",
  name: "Black album",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.205, 0.008, 60], surface: [0.262, 0.01, 60], sunken: [0.17, 0.008, 60],
    ink: [0.945, 0.022, 90], "ink-soft": [0.8, 0.025, 85], line: [0.39, 0.014, 65], edge: [0.66, 0.028, 80],
    "series-2": [0.76, 0.1, 200],
    shade: [0, 0, 0, 0.4], shadow: [0, 0, 0, 0.62], scrim: [0.08, 0.005, 60, 0.82],
  },
  own: things([0.93, 0.022, 88], [0.82, 0.055, 85, 0.66], [1, 0, 0, 0.055], [1, 0, 0, 0]),
};

const denim: BaseTone = {
  id: "denim",
  name: "Denim",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.34, 0.065, 255], surface: [0.29, 0.052, 258], sunken: [0.255, 0.046, 258],
    ink: [0.972, 0.012, 230], "ink-soft": [0.87, 0.03, 240], line: [0.47, 0.06, 255], edge: [0.74, 0.05, 245],
    "series-2": [0.84, 0.09, 190],
    shade: [0.1, 0.04, 260, 0.34], shadow: [0.08, 0.04, 260, 0.6], scrim: [0.12, 0.04, 260, 0.82],
  },
  own: things([0.95, 0.018, 90], [0.87, 0.07, 92, 0.68], [1, 0, 0, 0.11], [1, 0, 0, 0]),
};

const caveat = '"Caveat", "Caveat Fallback", cursive';
const dm = '"DM Sans", "DM Sans Fallback", "Segoe UI", sans-serif';
const elite = '"Special Elite", "Special Elite Fallback", "Courier New", serif';
const karla = '"Karla", "Karla Fallback", "Segoe UI", sans-serif';
const reenie = '"Reenie Beanie", "Reenie Beanie Fallback", cursive';
const courier = '"Courier Prime", "Courier New", monospace';
const marker = '"Permanent Marker", "Permanent Marker Fallback", cursive';
const nunito = '"Nunito Sans", "Nunito Sans Fallback", "Segoe UI", sans-serif';
const patrick = '"Patrick Hand", "Patrick Hand Fallback", cursive';

const sizes = { "leading-body": "1.55", "weight-body": "400", "weight-strong": "700", "tracking-display": "0em" };

export const theme: Theme = {
  slug: "scrapbook",
  order: 14,
  name: "Scrapbook",
  otherNames: ["Collage", "Junk journal", "Sticker book", "Paper craft"],
  mood: "playful",
  traits: ["paper", "tape", "stickers", "handwriting", "collage", "torn", "postcard", "stamp", "journal", "craft"],
  goodFor: ["marketing", "portfolio", "events", "commerce"],
  summary: "A table of torn paper, tape, and postcards you can pick up and stick down again.",
  accent: [0.56, 0.19, 12],
  baseTones: [kraft, mat, album, denim],
  types: [
    {
      id: "diary",
      name: "Diary",
      families: ["Caveat", "DM Sans"],
      tokens: {
        ...sizes,
        "font-display": caveat, "font-body": dm, "scrapbook-font-hand": caveat, "scrapbook-font-label": elite,
        "text-display": "clamp(3.25rem, 6.6vw, 6rem)", "text-title": "clamp(2.5rem, 4.4vw, 3.75rem)", "text-heading": "1.875rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem", "scrapbook-text-hand": "1.625rem",
        "weight-display": "700", "weight-heading": "700", "leading-display": "0.95",
      },
    },
    {
      id: "typed",
      name: "Typewriter",
      families: ["Special Elite", "Karla"],
      tokens: {
        ...sizes,
        "font-display": elite, "font-body": karla, "scrapbook-font-hand": reenie, "scrapbook-font-label": courier,
        "text-display": "clamp(2.25rem, 4.4vw, 4.25rem)", "text-title": "clamp(1.75rem, 3vw, 2.75rem)", "text-heading": "1.375rem",
        "text-lead": "1.1875rem", "text-body": "1.0625rem", "text-small": "0.875rem", "scrapbook-text-hand": "1.875rem",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.12",
      },
    },
    {
      id: "marker",
      name: "Felt tip",
      families: ["Permanent Marker", "Nunito Sans"],
      tokens: {
        ...sizes,
        "font-display": marker, "font-body": nunito, "scrapbook-font-hand": patrick, "scrapbook-font-label": patrick,
        "text-display": "clamp(2.5rem, 4.9vw, 4.75rem)", "text-title": "clamp(1.875rem, 3.2vw, 2.875rem)", "text-heading": "1.375rem",
        "text-lead": "1.1875rem", "text-body": "1rem", "text-small": "0.875rem", "scrapbook-text-hand": "1.3125rem",
        "weight-display": "400", "weight-heading": "400", "leading-display": "1.15",
      },
    },
  ],
  corners: [
    { id: "scissor", name: "Scissor cut", tokens: { "radius-control": "0.1875rem", "radius-card": "0.25rem", "radius-large": "0.375rem", "radius-pill": "62rem" } },
    { id: "punch", name: "Corner punch", tokens: { "radius-control": "0.75rem", "radius-card": "1rem", "radius-large": "1.5rem", "radius-pill": "62rem" } },
    { id: "die", name: "Die cut", tokens: { "radius-control": "1.375rem", "radius-card": "1.875rem", "radius-large": "2.75rem", "radius-pill": "62rem" } },
  ],
  densities: [
    { id: "album", name: "Album page", tokens: { "space-xs": "0.25rem", "space-sm": "0.625rem", "space-md": "1rem", "space-lg": "1.625rem", "space-xl": "2.75rem", "space-2xl": "4.25rem", "space-section": "clamp(4rem, 9vw, 7.5rem)", "control-height": "2.875rem" } },
    { id: "loose", name: "Loose leaf", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "1.25rem", "space-lg": "2.125rem", "space-xl": "3.5rem", "space-2xl": "5.5rem", "space-section": "clamp(5.5rem, 12vw, 10rem)", "control-height": "3.25rem" } },
    { id: "stuffed", name: "Stuffed journal", tokens: { "space-xs": "0.25rem", "space-sm": "0.5rem", "space-md": "0.75rem", "space-lg": "1.125rem", "space-xl": "1.875rem", "space-2xl": "3rem", "space-section": "clamp(2.75rem, 5.5vw, 4.5rem)", "control-height": "2.75rem" } },
  ],
  motions: [
    { id: "paper", name: "Paper", tokens: { "duration-press": "110ms", "duration-quick": "220ms", "duration-move": "520ms", "duration-scene": "900ms", "duration-hold": "2400ms", "ease-out": "cubic-bezier(0.2, 0.75, 0.2, 1)", "ease-spring": "cubic-bezier(0.34, 1.5, 0.55, 1)" } },
    { id: "brisk", name: "Brisk", tokens: { "duration-press": "70ms", "duration-quick": "140ms", "duration-move": "300ms", "duration-scene": "550ms", "duration-hold": "1600ms", "ease-out": "cubic-bezier(0.2, 0.9, 0.25, 1)", "ease-spring": "cubic-bezier(0.3, 1.3, 0.6, 1)" } },
    { id: "sunday", name: "Sunday", tokens: { "duration-press": "160ms", "duration-quick": "340ms", "duration-move": "820ms", "duration-scene": "1400ms", "duration-hold": "3200ms", "ease-out": "cubic-bezier(0.3, 0.6, 0.2, 1)", "ease-spring": "cubic-bezier(0.34, 1.7, 0.5, 1)" } },
  ],
  tokens: {
    "border-width": "2px",
    "layout-width": "78rem",
    "layout-side": "15rem",
    // Paper on a table: a tight dark line under the edge and a wider soft fall beside it.
    "shadow-control": "0 1px 1px var(--color-shade), 0 0.375rem 0.625rem -0.25rem var(--color-shadow)",
    "shadow-raised": "0 1px 2px var(--color-shade), 0 0.875rem 1.25rem -0.75rem var(--color-shadow)",
    "shadow-floating": "0 2px 4px var(--color-shade), 0 2rem 2.75rem -1.25rem var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 5px var(--color-shade)",
    "shadow-pressed": "0 0 0 1px var(--color-shade)",
  },
  locks: {},
};
