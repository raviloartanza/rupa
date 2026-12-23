// Object Stage: a maker of one lamp. The lamp is the only light on the page. Each palette is a
// lamp of its own: the colour of its light, its metal, its stone, its bench, and its wall.
import type { Oklch } from "../../engine/colour";
import type { Colours, Pair, Palette, Theme } from "../../engine/types";

/** The room of one hue: a near-black ground, warm or cool, and words in its pale tint. */
const room = (hue: number, chroma: number, ink: Oklch, accent: Oklch): Colours => ({
  ground: [0.15, chroma, hue],
  surface: [0.19, chroma * 1.2, hue],
  sunken: [0.12, chroma * 0.8, hue],
  ink,
  "ink-soft": [0.73, ink[1], ink[2]],
  line: [0.3, chroma * 1.6, hue],
  edge: [0.56, chroma * 2, hue],
  accent,
  positive: [0.8, 0.1, 150],
  "positive-soft": [0.26, 0.04, 150],
  caution: [0.83, 0.12, 80],
  "caution-soft": [0.27, 0.045, 75],
  danger: [0.75, 0.14, 28],
  "danger-soft": [0.27, 0.06, 28],
  shadow: [0.04, 0.01, hue, 0.6],
  scrim: [0.09, chroma, hue, 0.74],
});

/** A lamp's own materials, as the scene and the swatches take them. */
const materials = (metal: string, stone: string, wood: string, wall: string, glass: string): Record<string, string> => ({
  "object-stage-metal": metal,
  "object-stage-stone": stone,
  "object-stage-wood": wood,
  "object-stage-wall": wall,
  "object-stage-glass": glass,
});

const palettes: Palette[] = [
  {
    id: "amber",
    name: "Amber and brass",
    tone: "dark",
    colours: room(60, 0.012, [0.93, 0.02, 85], [0.8, 0.13, 75]),
    own: materials("oklch(0.79 0.095 84)", "oklch(0.7 0.03 75)", "oklch(0.7 0.02 60)", "oklch(0.53 0.015 70)", "oklch(0.95 0.025 85)"),
  },
  {
    id: "moon",
    name: "Moon and nickel",
    tone: "dark",
    colours: room(255, 0.016, [0.93, 0.01, 245], [0.82, 0.08, 235]),
    own: materials("oklch(0.82 0.012 250)", "oklch(0.42 0.02 255)", "oklch(0.55 0.025 260)", "oklch(0.5 0.035 255)", "oklch(0.93 0.035 230)"),
  },
  {
    id: "verdigris",
    name: "Verdigris and bronze",
    tone: "dark",
    colours: room(170, 0.02, [0.93, 0.018, 130], [0.84, 0.12, 120]),
    own: materials("oklch(0.62 0.07 70)", "oklch(0.55 0.06 165)", "oklch(0.6 0.04 70)", "oklch(0.47 0.05 170)", "oklch(0.88 0.09 150)"),
  },
  {
    id: "claret",
    name: "Claret and copper",
    tone: "dark",
    colours: room(20, 0.028, [0.93, 0.018, 50], [0.76, 0.13, 40]),
    own: materials("oklch(0.7 0.12 45)", "oklch(0.4 0.09 20)", "oklch(0.62 0.07 35)", "oklch(0.45 0.07 18)", "oklch(0.9 0.07 45)"),
  },
  {
    id: "chalk",
    name: "Chalk and black steel",
    tone: "dark",
    colours: room(90, 0.004, [0.95, 0.008, 95], [0.92, 0.045, 90]),
    own: materials("oklch(0.42 0.008 260)", "oklch(0.9 0.008 90)", "oklch(0.56 0.008 70)", "oklch(0.6 0.005 90)", "oklch(0.97 0.008 90)"),
  },
];

/** A serif that speaks quietly over a plain sans; each pair sets its own weights and measures. */
const pair = (id: string, name: string, heading: string, text: string, generic: "serif" | "sans-serif", more: Record<string, string>): Pair => ({
  id,
  name,
  heading,
  text,
  tokens: {
    "font-display": `"${heading}", "${heading} Fallback", ${generic}`,
    "font-body": `"${text}", "${text} Fallback", sans-serif`,
    "weight-display": "400",
    "weight-heading": "400",
    "weight-body": "400",
    "weight-strong": "600",
    "leading-display": "0.94",
    "leading-body": "1.6",
    "tracking-display": "-0.02em",
    ...more,
  },
});

export const theme: Theme = {
  slug: "object-stage",
  name: "Object Stage",
  otherNames: ["product stage", "spotlight"],
  order: 1,
  mood: "refined",
  kinds: ["shops", "portfolios"],
  traits: ["3D", "dark", "serif", "product", "lamp", "configurator", "scroll camera", "warm", "premium"],
  application: "A workshop that makes one lamp, to order",
  turn: 0.45,
  palettes,
  pairs: [
    pair("letterpress", "Letterpress", "Hedvig Letters Serif", "Hanken Grotesk", "serif", { "tracking-display": "-0.025em" }),
    pair("atelier", "Atelier", "Cormorant Garamond", "Jost", "serif", { "weight-display": "300", "weight-heading": "500", "leading-display": "0.96", "tracking-display": "-0.01em" }),
    pair("gallery", "Gallery", "Bodoni Moda", "Figtree", "serif", { "weight-strong": "600", "tracking-display": "-0.03em" }),
    pair("evening", "Evening", "Instrument Serif", "Instrument Sans", "serif", { "leading-display": "0.92", "tracking-display": "-0.015em" }),
    pair("foundry", "Foundry", "Schibsted Grotesk", "Schibsted Grotesk", "sans-serif", { "weight-display": "400", "weight-heading": "500", "leading-display": "0.98", "tracking-display": "-0.04em" }),
  ],
  tokens: {
    "text-display": "clamp(5.5rem, 19vw, 19rem)",
    "text-title": "clamp(2.25rem, 4.4vw, 4.25rem)",
    "text-heading": "1.5rem",
    "text-lead": "1.1875rem",
    "text-body": "1rem",
    "text-small": "0.875rem",
    "radius-control": "999px",
    "radius-card": "14px",
    "radius-large": "22px",
    "radius-pill": "999px",
    "border-width": "1px",
    "space-xs": "4px",
    "space-sm": "8px",
    "space-md": "16px",
    "space-lg": "24px",
    "space-xl": "40px",
    "space-2xl": "72px",
    "space-section": "clamp(96px, 13vw, 184px)",
    "control-height": "48px",
    "layout-width": "1240px",
    "layout-side": "clamp(20px, 6vw, 96px)",
    "shadow-control": "0 1px 2px var(--color-shadow)",
    "shadow-raised": "0 24px 48px -24px var(--color-shadow)",
    "shadow-floating": "0 40px 96px -32px var(--color-shadow), 0 8px 24px -8px var(--color-shadow)",
    "shadow-sunken": "inset 0 2px 6px var(--color-shadow)",
    "shadow-pressed": "inset 0 2px 8px var(--color-shadow)",
    "duration-press": "140ms",
    "duration-quick": "280ms",
    "duration-move": "560ms",
    "duration-scene": "1100ms",
    "duration-hold": "4000ms",
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-spring": "cubic-bezier(0.34, 1, 0.44, 1)",
  },
  // The lamp at rest, dimmed and brought up, turned, its finish and shade changed and, as the camera leaves, put
  // back; the camera goes to the dial and past the parts, the workshop's components pass, and the page returns as it
  // was. It lasts as long as the scene's own loop, so that the end meets the start.
  tour: [
    { at: 0.3, move: [0.68, 0.36], over: 0.6 },
    { at: 1, press: '[data-level-set="15"]' },
    { at: 2.3, press: '[data-level-set="100"]' },
    { at: 2.9, press: 'button[data-turn-by="0.6"]' },
    { at: 3.4, press: 'button[data-finish="blackened"]' },
    { at: 4, press: 'button[data-shade="globe"]' },
    { at: 4.7, press: 'button[data-finish="brushed"]' },
    { at: 4.9, press: 'button[data-shade="dome"]' },
    { at: 5.1, press: 'button[data-turn-by="-0.6"]' },
    { at: 5.3, scroll: "[data-story] > section:nth-of-type(2)", over: 0.8 },
    { at: 6.4, scroll: "[data-story] > section:nth-of-type(4)", over: 1.1 },
    { at: 7.9, scroll: "#bench", over: 0.8 },
    { at: 8.75, press: '[role="tab"]:nth-child(2)' },
    { at: 9, scroll: "#order", over: 0.4 },
    { at: 9.42, press: '[role="tab"]:nth-child(1)' },
    { at: 9.56, press: '[data-level-set="70"]' },
    { at: 9.6, scroll: 0, over: 0.8 },
    { at: 10.4, move: [0.5, 0.5], over: 0.4 },
    { at: 12, end: true },
  ],
};
