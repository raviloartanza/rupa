// The fixture: one plain theme with every core component and state, five palettes, five
// pairs, a small scene with one file, and a tour. It proves the engine, the theme contract,
// the recorder, and the prompt until the first real theme stands, and it is the shape a new
// theme starts from. The gallery never shows it, and no build holds it unless
// RUPA_FIXTURE=1.
import type { Colours, Pair, Theme } from "../../../src/engine/types";

/** What every light palette of this theme shares: the colours of status, shadow, and scrim. */
const status = {
  positive: [0.46, 0.11, 150], "positive-soft": [0.94, 0.045, 150],
  caution: [0.46, 0.09, 70], "caution-soft": [0.94, 0.055, 85],
  danger: [0.5, 0.17, 27], "danger-soft": [0.94, 0.03, 27],
  shadow: [0.25, 0.03, 260, 0.14], scrim: [0.2, 0.02, 260, 0.5],
} satisfies Partial<Colours>;

/** A light ground of one hue: how strong it is, and the accent that stands on it. */
const paper = (hue: number, chroma: number, accent: Colours["accent"]): Colours => ({
  ...status,
  ground: [0.965, chroma, hue], surface: [0.99, chroma / 2, hue], sunken: [0.93, chroma * 1.4, hue],
  ink: [0.22, 0.02, hue], "ink-soft": [0.45, 0.025, hue], line: [0.88, chroma * 1.5, hue], edge: [0.6, 0.02, hue],
  accent,
});

/** A sans for headings and text; a pair changes the faces and the measures that go with them. */
const pair = (id: string, name: string, heading: string, text: string, generic: "serif" | "sans-serif", tracking: string): Pair => ({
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
    "leading-display": "1.02",
    "leading-body": "1.55",
    "tracking-display": tracking,
  },
});

export const theme: Theme = {
  slug: "fixture",
  name: "Fixture",
  otherNames: ["test theme"],
  order: 1000,
  mood: "calm",
  kinds: ["work-tools", "developer-tools"],
  traits: ["plain", "complete", "3D"],
  application: "A made-up almanac of tide tables",
  turn: 0.6,
  palettes: [
    { id: "chalk", name: "Chalk", tone: "light", colours: paper(255, 0.006, [0.52, 0.17, 262]), own: { "fixture-glow": "oklch(0.82 0.09 262)" } },
    { id: "sand", name: "Sand", tone: "light", colours: paper(80, 0.018, [0.5, 0.11, 50]), own: { "fixture-glow": "oklch(0.83 0.1 70)" } },
    { id: "sage", name: "Sage", tone: "light", colours: paper(150, 0.012, [0.46, 0.1, 158]), own: { "fixture-glow": "oklch(0.83 0.09 155)" } },
    { id: "rose", name: "Rose", tone: "light", colours: paper(20, 0.012, [0.55, 0.19, 15]), own: { "fixture-glow": "oklch(0.82 0.1 15)" } },
    {
      id: "night",
      name: "Night",
      tone: "dark",
      colours: {
        ground: [0.17, 0.012, 265], surface: [0.215, 0.015, 265], sunken: [0.14, 0.01, 265],
        ink: [0.94, 0.006, 260], "ink-soft": [0.76, 0.015, 260], line: [0.3, 0.015, 265], edge: [0.6, 0.02, 265],
        accent: [0.76, 0.12, 255],
        positive: [0.8, 0.12, 150], "positive-soft": [0.29, 0.045, 150],
        caution: [0.83, 0.11, 80], "caution-soft": [0.3, 0.045, 75],
        danger: [0.76, 0.13, 27], "danger-soft": [0.3, 0.06, 27],
        shadow: [0, 0, 0, 0.5], scrim: [0.08, 0.01, 265, 0.7],
      },
      own: { "fixture-glow": "oklch(0.55 0.12 255)" },
    },
  ],
  pairs: [
    pair("plain", "Plain", "Instrument Sans", "Instrument Sans", "sans-serif", "-0.025em"),
    pair("almanac", "Almanac", "Fraunces", "Source Sans 3", "serif", "-0.015em"),
    pair("gauge", "Gauge", "Space Grotesk", "Inter", "sans-serif", "-0.03em"),
    pair("journal", "Journal", "Playfair Display", "Karla", "serif", "-0.01em"),
    pair("buoy", "Buoy", "Nunito", "Nunito Sans", "sans-serif", "-0.01em"),
  ],
  tokens: {
    "text-display": "clamp(2.75rem, 7vw, 5.5rem)",
    "text-title": "clamp(1.75rem, 3vw, 2.5rem)",
    "text-heading": "1.25rem",
    "text-lead": "1.1875rem",
    "text-body": "1rem",
    "text-small": "0.875rem",
    "radius-control": "10px",
    "radius-card": "16px",
    "radius-large": "24px",
    "radius-pill": "999px",
    "border-width": "1px",
    "space-xs": "4px",
    "space-sm": "8px",
    "space-md": "16px",
    "space-lg": "24px",
    "space-xl": "40px",
    "space-2xl": "64px",
    "space-section": "clamp(72px, 10vw, 128px)",
    "control-height": "44px",
    "layout-width": "1120px",
    "layout-side": "clamp(20px, 5vw, 56px)",
    "shadow-control": "0 1px 2px var(--color-shadow)",
    "shadow-raised": "0 2px 4px var(--color-shadow), 0 12px 32px -12px var(--color-shadow)",
    "shadow-floating": "0 8px 16px var(--color-shadow), 0 32px 64px -24px var(--color-shadow)",
    "shadow-sunken": "inset 0 1px 3px var(--color-shadow)",
    "shadow-pressed": "inset 0 2px 4px var(--color-shadow)",
    "duration-press": "120ms",
    "duration-quick": "200ms",
    "duration-move": "360ms",
    "duration-scene": "700ms",
    "duration-hold": "4000ms",
    "ease-out": "cubic-bezier(0.16, 1, 0.3, 1)",
    "ease-spring": "cubic-bezier(0.34, 1.4, 0.64, 1)",
    "fixture-hero-height": "92svh",
  },
  tour: [
    { at: 0.4, move: [0.72, 0.42], over: 1.4 },
    { at: 2, press: "[data-tour=spring]" },
    { at: 3, move: [0.5, 0.5], over: 0.6 },
    { at: 3.2, scroll: "#harbours", over: 1.4 },
    { at: 4.9, press: "[data-tour=add]" },
    { at: 6, press: "[data-tour=cancel]" },
    { at: 6.1, scroll: "#tables", over: 0.8 },
    { at: 7, press: "[data-tour=week]" },
    { at: 7.4, press: "[data-tour=today]" },
    // Back to the start, in time for everything that eases to come to rest.
    { at: 7.5, scroll: 0, over: 0.8 },
    { at: 8.35, press: "[data-tour=neap]" },
    { at: 8.55, move: [-0.1, 0.5], over: 0.2 },
    { at: 10, end: true },
  ],
};
