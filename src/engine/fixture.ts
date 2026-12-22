// A small theme for the engine's tests: one light and one dark tone, and a lock.
import { formatOklch, type Oklch } from "./colour";
import { COMPONENTS } from "./components";
import { COLOUR_NAMES, TOKEN_NAMES, type BaseTone, type ColourName, type Option, type Pattern, type Theme } from "./types";

const colours = (values: Partial<Record<ColourName, Oklch>>, other: Oklch) =>
  Object.fromEntries(COLOUR_NAMES.map((name) => [name, values[name] ?? other])) as Record<ColourName, Oklch>;

export const paper: BaseTone = {
  id: "paper",
  name: "Paper",
  tone: "light",
  colours: colours({ ground: [0.96, 0.01, 90], surface: [0.99, 0.005, 90], sunken: [0.93, 0.02, 90] }, [0.3, 0.02, 90]),
};

export const night: BaseTone = {
  id: "night",
  name: "Night",
  tone: "dark",
  colours: colours({ ground: [0.22, 0.03, 260], surface: [0.28, 0.035, 260], sunken: [0.19, 0.03, 260] }, [0.9, 0.02, 90]),
};

const options = (name: string, ...ids: string[]): Option[] =>
  ids.map((id) => ({ id, name: id, tokens: { [name]: `${id}-value` } }));

/** Every shared name that no option gives, so the fixture resolves the whole set. */
const rest = Object.fromEntries(
  TOKEN_NAMES.filter((name) => !name.startsWith("color-") && name !== "scheme").map((name) => [name, "fixed"]),
);

export const fixture: Theme = {
  slug: "fixture",
  order: 1,
  name: "Fixture",
  otherNames: [],
  mood: "calm",
  traits: ["test"],
  goodFor: ["product"],
  summary: "A theme for tests.",
  accent: [0.62, 0.19, 30],
  baseTones: [paper, night],
  types: [
    { id: "a", name: "A", families: ["Inter"], tokens: { "font-display": '"Inter", sans-serif', "font-body": '"Inter", sans-serif' } },
    { id: "b", name: "B", families: ["Lora"], tokens: { "font-display": '"Lora", serif', "font-body": '"Lora", serif' } },
  ],
  corners: options("radius-card", "round", "square"),
  densities: options("space-md", "roomy", "snug"),
  motions: options("duration-quick", "lively", "quiet"),
  tokens: { ...rest, "fixture-own": "kept", "color-fixed": formatOklch([0.5, 0, 0]) },
  locks: { corners: "Square corners would undo this theme." },
};

/** A pattern of the fixture theme, as the build would make it. */
export const fixturePattern: Pattern = {
  slug: "fixture",
  name: "Fixture",
  summary: "A theme for tests.",
  prose: {
    Overview: "Plain and still.",
    Colors: "Ink on paper.",
    Typography: "One face.",
    Layout: "### The landing page\n\nOne column.\n\n### The application screen\n\nA rail and a body.",
    "Elevation & Depth": "Flat.",
    Shapes: "Square.",
    Motion: "Nothing loops.",
    Voice: "Say it once.",
    "The object": "A box.",
    "Do's and Don'ts": "- Do keep it flat.",
  },
  notes: Object.fromEntries(COMPONENTS.map(([name]) => [name, `The ${name} is square.`])),
  checks: ["The paper is warm."],
  shared: {
    task: "Build {name} in this project.",
    outline: "One element a line.",
    components: "Each part follows.",
    object: "A still stands first.",
    build: "1. Tokens.\n2. Parts.",
    checks: ["Text is readable."],
  },
  skeletons: {
    landing: 'main > h1 "3w"',
    app: ".app\n <navigation>",
    parts: Object.fromEntries(COMPONENTS.map(([name, mark]) => [name, `.${mark}`])),
  },
  recipes: ".button { color: var(--color-ink); }\n",
  motion: "export function start(root) {}\n",
  object: "export function shape(THREE) {}\n",
};
