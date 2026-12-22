// The Data Model of docs/ARCHITECTURE.md.
import type { Oklch } from "./colour";

export type Tone = "light" | "dark";

export type Mood = "calm" | "refined" | "bold" | "playful" | "retro" | "futuristic" | "technical";

export type Use = "marketing" | "product" | "portfolio" | "commerce" | "events";

export type SettingName = "accent" | "base" | "type" | "corners" | "density" | "motion";

/** One value of each name; a name is a CSS custom property without its dashes. */
export type Tokens = Record<string, string>;

/** The colours a base tone gives. The accent's four are derived from the visitor's colour. */
export const COLOUR_NAMES = [
  "ground", "surface", "sunken", "ink", "ink-soft", "line", "edge",
  "positive", "positive-soft", "caution", "caution-soft", "info", "info-soft", "danger", "danger-soft",
  "series-2", "shade", "highlight", "shadow", "scrim",
] as const;

export type ColourName = (typeof COLOUR_NAMES)[number];

export type Option = { id: string; name: string; tokens: Tokens };

/**
 * `own` are values of the theme's own that change with the tone, each named under its slug: a
 * colour, or CSS as it is written, such as the blend mode two inks need on dark paper.
 */
export type BaseTone = { id: string; name: string; tone: Tone; colours: Record<ColourName, Oklch>; own?: Record<string, Oklch | string> };

/** A pair of typefaces with its scale; `families` are their names on Google Fonts. */
export type TypeOption = Option & { families: string[] };

export type Theme = {
  slug: string;
  name: string;
  otherNames: string[];
  mood: Mood;
  /** Its place among the themes of the gallery: the lowest hangs first. No two share one. */
  order: number;
  /** Words search finds it by. */
  traits: string[];
  /** The two or three things it is best for (PRD, FR-04). */
  goodFor: Use[];
  /** One line under the name. */
  summary: string;
  /** The accent of the default cut. */
  accent: Oklch;
  /** In every list the first option is the default cut's. */
  baseTones: BaseTone[];
  types: TypeOption[];
  corners: Option[];
  densities: Option[];
  motions: Option[];
  /** Tokens no setting changes. */
  tokens: Tokens;
  /** The reason a setting cannot be changed, shown to the visitor. */
  locks: Partial<Record<SettingName, string>>;
};

export type Settings = {
  accent: Oklch;
  base: string;
  type: string;
  corners: string;
  density: string;
  motion: string;
};

/** The names every theme resolves. A theme adds names of its own under its slug. */
export const TOKEN_NAMES = [
  "scheme",
  ...COLOUR_NAMES.map((name) => `color-${name}`),
  "color-accent", "color-on-accent", "color-accent-text", "color-accent-soft",
  "font-display", "font-body",
  "text-display", "text-title", "text-heading", "text-lead", "text-body", "text-small",
  "weight-display", "weight-heading", "weight-body", "weight-strong",
  "leading-display", "leading-body", "tracking-display",
  "radius-control", "radius-card", "radius-large", "radius-pill",
  "border-width",
  "space-xs", "space-sm", "space-md", "space-lg", "space-xl", "space-2xl", "space-section",
  "control-height", "layout-width", "layout-side",
  "shadow-control", "shadow-raised", "shadow-floating", "shadow-sunken", "shadow-pressed",
  "duration-press", "duration-quick", "duration-move", "duration-scene", "duration-hold",
  "ease-out", "ease-spring",
];

/** Everything a prompt needs that no setting changes; the build makes one a theme. */
export type Pattern = {
  slug: string;
  name: string;
  summary: string;
  /** The theme's own words, by the heading of content/themes/<slug>.md. */
  prose: Record<string, string>;
  /** Its notes on each interface part. */
  notes: Record<string, string>;
  /** Its own yes-or-no checks. */
  checks: string[];
  /** Tokens nothing in the theme reads, which its prompt leaves out. */
  unused?: string[];
  /** content/prompt/, the parts every prompt shares. */
  shared: { task: string; outline: string; components: string; object: string; build: string; checks: string[] };
  /** Both views and each interface part, as outlines of their markup. */
  skeletons: { landing: string; app: string; parts: Record<string, string> };
  /** The theme's three files, as the frame runs them. */
  recipes: string;
  motion: string;
  object: string;
};
