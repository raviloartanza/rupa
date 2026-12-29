// The Data Model of docs/ARCHITECTURE.md.
import type { Oklch } from "./colour";

export const MOODS = ["calm", "refined", "bold", "playful", "futuristic", "technical"] as const;
export type Mood = (typeof MOODS)[number];

export const KINDS = ["work-tools", "shops", "finance", "learning", "media", "events", "portfolios", "stays", "developer-tools"] as const;
export type Kind = (typeof KINDS)[number];

export type Tone = "light" | "dark";

/** One value of each name; a name is a CSS custom property without its dashes. */
export type Tokens = Record<string, string>;

/** The colours a palette gives. The engine makes `on-accent`, `accent-text`, and `accent-soft`. */
export const COLOUR_NAMES = [
  "ground", "surface", "sunken", "ink", "ink-soft", "line", "edge", "accent",
  "positive", "positive-soft", "caution", "caution-soft", "danger", "danger-soft",
  "shadow", "scrim",
] as const;
export type ColourName = (typeof COLOUR_NAMES)[number];
export type Colours = Record<ColourName, Oklch>;

export const DERIVED_NAMES = ["on-accent", "accent-text", "accent-soft"] as const;
export type FullColours = Colours & Record<(typeof DERIVED_NAMES)[number], Oklch>;

/**
 * `own` are values of the theme's own that change with the palette, each named under the
 * theme's slug: an oklch() colour, whose hue turns with an own colour, or CSS as written.
 */
export type Palette = { id: string; name: string; tone: Tone; colours: Colours; own?: Record<string, string> };

/**
 * Two typefaces, for headings and for text. `heading` and `text` are their names on Google
 * Fonts; `tokens` holds the stacks, weights, and measures that go with them.
 */
export type Pair = {
  id: string;
  name: string;
  heading: string;
  text: string;
  tokens: Tokens;
  /** For a family the look moves along more than its weights: what Google Fonts is asked for,
      as css2 takes it after the family's name (`wdth,wght@75..125,300..900`). */
  axes?: Record<string, string>;
};

/** A value the hero goes through in its preview: a control of it, or an attribute of one of
    its elements, taken from what the default look has to `to` and back. */
export type Swing = { selector: string; attribute?: string; to: number };

/** A theme's preview: how long it is, 7 to 9 seconds, and the values its hero goes through
    meanwhile (docs/ARCHITECTURE.md, Previews). What moves by itself in the hero comes round
    in the same time. */
export type Loop = { seconds: number; values: Swing[] };

export type Theme = {
  slug: string;
  name: string;
  otherNames: string[];
  /** Its place in the gallery: the lowest first. No two share one. */
  order: number;
  mood: Mood;
  /** The two or three kinds of application it suits. */
  kinds: Kind[];
  /** Words search finds it by. */
  traits: string[];
  /** One line: what the invented application is. */
  application: string;
  /** Five; the first is the default, and its tone is the theme's native one. */
  palettes: Palette[];
  /** Five; the first is the default. */
  pairs: Pair[];
  /** The share of the way by which an own colour turns the hue of the other colours: 0 to 1. */
  turn: number;
  /** The colour role that gives the hue of the theme's dark where its ground is light
      (dark.ts); without one, the ground. */
  dark?: ColourName;
  /** The tokens no look changes: sizes, spaces, corners, shadows, durations, and the theme's own. */
  tokens: Tokens;
  loop: Loop;
  /** For a look without a scene: what its measuring run does on its page, the element the
      pointer moves over, and what is pressed, in turn. A look with a scene that gives it has a
      row for the pressing and one down its guide. */
  run?: { point: string; press: string[] };
  /** The same for its dashboard, which is measured at its own address: a row presses these. */
  dashboardRun?: { point: string; press: string[] };
};

export type Look = { palette: string | { own: Oklch }; pair: string };

/** The tokens every theme gives beside its colours. A theme adds names of its own under its slug. */
export const TYPE_NAMES = [
  "font-display", "font-body",
  "weight-display", "weight-heading", "weight-body", "weight-strong",
  "leading-display", "leading-body", "tracking-display",
] as const;

export const SHAPE_NAMES = [
  "text-display", "text-title", "text-heading", "text-lead", "text-body", "text-small",
  "radius-control", "radius-card", "radius-large", "radius-pill",
  "border-width",
  "space-xs", "space-sm", "space-md", "space-lg", "space-xl", "space-2xl", "space-section",
  "control-height", "layout-width", "layout-side",
  "shadow-control", "shadow-raised", "shadow-floating", "shadow-sunken", "shadow-pressed",
  "duration-press", "duration-quick", "duration-move", "duration-scene", "duration-hold",
  "ease-out", "ease-spring",
] as const;

export const TOKEN_NAMES: readonly string[] = [
  "scheme",
  ...[...COLOUR_NAMES, ...DERIVED_NAMES].map((name) => `color-${name}`),
  ...TYPE_NAMES,
  ...SHAPE_NAMES,
];

/** A file a theme needs beside its code, as `files.json` of its folder lists it. */
export type FileEntry = {
  name: string;
  /** Bytes. */
  size: number;
  sha256: string;
  /** Where it comes from. */
  source: string;
  licence: "CC0" | "ours";
  /** What it is for. */
  use: string;
  /** False where a phone does without it. */
  phone?: boolean;
};

/** A file a prompt has downloaded: saved as `name`, fetched from `at` under the theme's files. */
export type PromptFile = {
  name: string;
  /** Its name at its address, with a hash of its content in it. */
  at: string;
  /** Bytes. */
  size: number;
  sha256: string;
  use: string;
};

/** The pictures of one palette, and what of its look tells it from the others. */
export type Pictures = { palette: string; tone: Tone; accent: string; ground: string; files: PromptFile[] };

/** The core components every theme makes its own, in the five groups of its guide and their order (PRD, The theme). */
export const GROUPS = {
  Actions: ["button", "link", "segmented", "menu"],
  Forms: ["input", "textarea", "search", "select", "checkbox", "radio", "switch", "slider"],
  Navigation: ["navigation", "tabs", "accordion"],
  Content: ["card", "list", "table", "badge", "avatar", "tooltip"],
  Feedback: ["dialog", "message", "progress", "empty"],
} as const;
export type Part = (typeof GROUPS)[keyof typeof GROUPS][number];
export const PARTS: readonly Part[] = Object.values(GROUPS).flat();

/** How the guide, a theme's prose, and the design document head each component. */
export const PART_TITLES: Record<Part, string> = {
  button: "Button", link: "Link", segmented: "Segmented control", menu: "Dropdown menu", input: "Input", textarea: "Textarea",
  search: "Search", select: "Select", checkbox: "Checkbox", radio: "Radio", switch: "Switch", slider: "Slider",
  navigation: "Navigation", tabs: "Tabs", accordion: "Accordion", card: "Card", list: "List", table: "Table", badge: "Badge",
  avatar: "Avatar", tooltip: "Tooltip", dialog: "Dialog", message: "Message", progress: "Progress and loading", empty: "Empty state",
};

/** Everything a prompt needs that no look changes; the build makes one a theme. */
export type Pattern = {
  slug: string;
  name: string;
  summary: string;
  /** The theme's own words, by the heading of its prose. */
  prose: Record<string, string>;
  /** Its notes on each core component, by the component's name. */
  notes: Record<string, string>;
  /** Its own yes-or-no checks. */
  checks: string[];
  /** Tokens nothing in the theme reads, which its prompt leaves out. */
  unused: string[];
  /** content/prompt/, the parts every prompt shares. */
  shared: { task: string; files: string; outline: string; components: string; motion: string; scene: string; start: string; still: string; techniques: string; build: string; checks: string[] };
  /** The first screen, an application screen, and each core component, as outlines of their markup. */
  outlines: { page: string; screen: string; parts: Record<string, string> };
  scene: boolean;
  /** Its application screen is its dashboard. */
  dashboard?: boolean;
  /** What the agent downloads whatever the look: the theme's code, then its textures and models. */
  files: PromptFile[];
  /** What it downloads for the look: the pictures of each palette. */
  pictures: Pictures[];
  /** Every typeface a look can name: the weights Google Fonts has of it, and a stand-in of the same measure. */
  faces: Record<string, { weights: number[]; standIn: string; axes?: string }>;
};
