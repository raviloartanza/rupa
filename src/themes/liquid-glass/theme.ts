// Liquid Glass: a player of music that is one drop of glass over a living liquid. Each palette
// is another liquid: what lies deep in it, the colour that leads, the one that follows, and the
// light in it.
import type { Oklch } from "../../engine/colour";
import type { Colours, Pair, Palette, Theme } from "../../engine/types";

/** The dark a liquid lies in, of one hue: near-black, with words in its palest tint. */
const night = (hue: number, chroma: number, accent: Oklch): Colours => ({
  ground: [0.15, chroma, hue],
  surface: [0.2, chroma * 1.15, hue],
  sunken: [0.12, chroma * 0.8, hue],
  ink: [0.975, 0.005, hue],
  "ink-soft": [0.875, Math.min(chroma, 0.02), hue],
  line: [0.32, chroma * 1.4, hue],
  edge: [0.62, chroma * 1.4, hue],
  accent,
  positive: [0.82, 0.13, 160],
  "positive-soft": [0.28, 0.05, 165],
  caution: [0.85, 0.12, 85],
  "caution-soft": [0.29, 0.05, 75],
  danger: [0.76, 0.15, 25],
  "danger-soft": [0.28, 0.07, 20],
  shadow: [0.05, 0.02, hue, 0.55],
  scrim: [0.1, chroma, hue, 0.62],
});

/** What a liquid is made of. */
const liquid = (deep: string, flame: string, bloom: string, cold: string): Record<string, string> => ({
  "liquid-glass-deep": deep,
  "liquid-glass-flame": flame,
  "liquid-glass-bloom": bloom,
  "liquid-glass-cold": cold,
});

const palettes: Palette[] = [
  {
    id: "ember",
    name: "Ember tide",
    tone: "dark",
    colours: night(250, 0.025, [0.72, 0.19, 36]),
    own: liquid("oklch(0.3 0.11 275)", "oklch(0.68 0.21 35)", "oklch(0.7 0.18 5)", "oklch(0.82 0.1 220)"),
  },
  {
    id: "abyss",
    name: "Abyssal green",
    tone: "dark",
    colours: night(215, 0.028, [0.8, 0.13, 185]),
    own: liquid("oklch(0.29 0.08 240)", "oklch(0.66 0.13 190)", "oklch(0.78 0.18 145)", "oklch(0.6 0.19 262)"),
  },
  {
    id: "nectar",
    name: "Nectar",
    tone: "dark",
    colours: night(55, 0.02, [0.82, 0.15, 75]),
    own: liquid("oklch(0.3 0.08 35)", "oklch(0.76 0.17 70)", "oklch(0.55 0.2 25)", "oklch(0.93 0.08 98)"),
  },
  {
    id: "ultraviolet",
    name: "Ultraviolet",
    tone: "dark",
    colours: night(295, 0.035, [0.74, 0.18, 320]),
    own: liquid("oklch(0.28 0.14 282)", "oklch(0.56 0.24 292)", "oklch(0.66 0.26 342)", "oklch(0.87 0.11 195)"),
  },
  {
    id: "mercury",
    name: "Mercury",
    tone: "dark",
    colours: night(260, 0.006, [0.9, 0.02, 240]),
    own: liquid("oklch(0.27 0.012 265)", "oklch(0.66 0.018 250)", "oklch(0.5 0.03 285)", "oklch(0.95 0.012 220)"),
  },
];

/** A heading face and a text face, each with the weights and measures that go with them. */
const pair = (id: string, name: string, heading: string, text: string, generic: "serif" | "sans-serif", more: Record<string, string>): Pair => ({
  id,
  name,
  heading,
  text,
  tokens: {
    "font-display": `"${heading}", "${heading} Fallback", ${generic}`,
    "font-body": `"${text}", "${text} Fallback", sans-serif`,
    "weight-display": "600",
    "weight-heading": "600",
    "weight-body": "400",
    "weight-strong": "600",
    "leading-display": "1",
    "leading-body": "1.5",
    "tracking-display": "-0.01em",
    ...more,
  },
});

export const theme: Theme = {
  slug: "liquid-glass",
  name: "Liquid Glass",
  otherNames: ["glassmorphism", "frosted glass"],
  order: 4,
  mood: "futuristic",
  kinds: ["media", "finance"],
  traits: ["dark", "glass", "refraction", "shader", "liquid", "music", "player", "sans", "translucent", "gradient"],
  application: "A player of music that is one drop of glass",
  turn: 1,
  palettes,
  pairs: [
    pair("clear", "Clear", "Instrument Sans", "Instrument Sans", "sans-serif", {}),
    pair("sleeve", "Sleeve notes", "Fraunces", "Figtree", "serif", { "weight-display": "500", "weight-heading": "500", "tracking-display": "-0.015em", "liquid-glass-advance": "0.5" }),
    pair("swell", "Swell", "Unbounded", "Onest", "sans-serif", {
      "weight-display": "500",
      "weight-heading": "500",
      "tracking-display": "-0.035em",
      // A very wide face: a size down, so that a title still fits its pane.
      "text-display": "clamp(2.75rem, 4.6vw, 4.5rem)",
      "liquid-glass-advance": "0.74",
      "text-title": "clamp(1.625rem, 2.8vw, 2.5rem)",
    }),
    pair("tide", "Tide table", "Syne", "DM Sans", "sans-serif", { "weight-display": "700", "weight-heading": "700", "tracking-display": "-0.02em", "liquid-glass-advance": "0.62" }),
    pair("poolside", "Poolside", "Sora", "Albert Sans", "sans-serif", { "weight-display": "600", "tracking-display": "-0.035em", "liquid-glass-advance": "0.6" }),
  ],
  tokens: {
    "text-display": "clamp(3.75rem, 6vw, 6rem)",
    // How wide a letter of the title is, against its size: what a long title steps down by.
    "liquid-glass-advance": "0.52",
    "text-title": "clamp(2rem, 3.6vw, 3.25rem)",
    "text-heading": "1.375rem",
    "text-lead": "1.1875rem",
    "text-body": "1rem",
    "text-small": "0.875rem",
    "radius-control": "999px",
    "radius-card": "24px",
    "radius-large": "44px",
    "radius-pill": "999px",
    "border-width": "1px",
    "space-xs": "4px",
    "space-sm": "8px",
    "space-md": "16px",
    "space-lg": "24px",
    "space-xl": "40px",
    "space-2xl": "72px",
    "space-section": "clamp(96px, 12vw, 168px)",
    "control-height": "48px",
    "layout-width": "1160px",
    "layout-side": "clamp(16px, 4vw, 56px)",
    "shadow-control": "0 4px 14px -6px var(--color-shadow)",
    "shadow-raised": "0 18px 40px -18px var(--color-shadow)",
    "shadow-floating": "0 36px 80px -28px var(--color-shadow), 0 10px 24px -14px var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 8px var(--color-shadow)",
    "shadow-pressed": "inset 0 3px 10px var(--color-shadow)",
    "duration-press": "150ms",
    "duration-quick": "380ms",
    "duration-move": "760ms",
    "duration-scene": "1600ms",
    "duration-hold": "6000ms",
    "ease-out": "cubic-bezier(0.35, 0.3, 0.1, 1)",
    "ease-spring": "cubic-bezier(0.45, 0.2, 0.15, 1)",
    // How much the styles' own glass frosts what is behind it, where no shader draws it.
    "liquid-glass-frost": "22px",
  },
  // The drop parts and runs together by itself; the liquid goes round in the same time.
  loop: {
    seconds: 8,
    values: [{ selector: "[data-drop]", attribute: "data-open", to: 1 }],
  },
  // On the measuring page the drop is parted and lets run together again, and the guide is scrolled.
  run: { point: ".drop", press: ["[data-drop-open]", ".hero"] },
};
