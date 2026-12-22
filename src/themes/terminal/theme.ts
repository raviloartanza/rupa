// Terminal: a grid of character cells. One face at almost one size, boxes drawn as lines that
// share their sides, colour by role, and reverse video for "this one".
import type { BaseTone, Theme } from "../../engine/types";

// Statuses and the second series are the same on every dark tone but the amber one.
const onDark = {
  positive: [0.83, 0.17, 150], "positive-soft": [0.29, 0.065, 152],
  caution: [0.85, 0.14, 82], "caution-soft": [0.3, 0.06, 76],
  info: [0.81, 0.1, 232], "info-soft": [0.29, 0.065, 245],
  danger: [0.76, 0.15, 24], "danger-soft": [0.28, 0.08, 24],
  "series-2": [0.74, 0.14, 310],
} satisfies Partial<BaseTone["colours"]>;

const voidTone: BaseTone = {
  id: "void",
  name: "Void",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.155, 0.006, 260], surface: [0.205, 0.01, 260], sunken: [0.125, 0.006, 260],
    ink: [0.93, 0.012, 210], "ink-soft": [0.73, 0.022, 232], line: [0.34, 0.016, 252], edge: [0.56, 0.026, 248],
    highlight: [0.93, 0.012, 210], shade: [0.1, 0.006, 260], shadow: [0.02, 0, 0, 0.9], scrim: [0.06, 0.008, 260, 0.78],
  },
};

const midnight: BaseTone = {
  id: "midnight",
  name: "Midnight",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.215, 0.045, 272], surface: [0.26, 0.052, 272], sunken: [0.18, 0.04, 272],
    ink: [0.92, 0.03, 260], "ink-soft": [0.76, 0.055, 265], line: [0.39, 0.06, 272], edge: [0.6, 0.075, 268],
    highlight: [0.92, 0.03, 260], shade: [0.14, 0.035, 272], shadow: [0.05, 0.02, 272, 0.9], scrim: [0.08, 0.03, 272, 0.78],
  },
};

const amber: BaseTone = {
  id: "amber",
  name: "Amber tube",
  tone: "dark",
  colours: {
    ...onDark,
    ground: [0.17, 0.022, 62], surface: [0.215, 0.03, 64], sunken: [0.14, 0.018, 60],
    ink: [0.86, 0.125, 80], "ink-soft": [0.72, 0.095, 74], line: [0.35, 0.05, 68], edge: [0.56, 0.085, 70],
    "series-2": [0.75, 0.12, 200],
    highlight: [0.86, 0.125, 80], shade: [0.11, 0.015, 60], shadow: [0.04, 0.01, 60, 0.9], scrim: [0.08, 0.015, 60, 0.78],
  },
};

const paper: BaseTone = {
  id: "paper",
  name: "Line printer",
  tone: "light",
  colours: {
    ground: [0.968, 0.012, 100], surface: [0.935, 0.022, 110], sunken: [0.988, 0.007, 100],
    ink: [0.22, 0.02, 245], "ink-soft": [0.43, 0.03, 245], line: [0.82, 0.03, 130], edge: [0.56, 0.035, 160],
    positive: [0.43, 0.12, 150], "positive-soft": [0.91, 0.07, 150],
    caution: [0.45, 0.1, 68], "caution-soft": [0.92, 0.085, 88],
    info: [0.44, 0.13, 255], "info-soft": [0.91, 0.045, 245],
    danger: [0.47, 0.19, 27], "danger-soft": [0.92, 0.05, 24],
    "series-2": [0.47, 0.17, 310],
    highlight: [1, 0, 0], shade: [0.6, 0.03, 160], shadow: [0.22, 0.02, 245, 0.35], scrim: [0.3, 0.02, 245, 0.55],
  },
};

const code = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';
const plex = '"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace';

/** One row of text is 1.5rem in every option; spaces are quarters of it. */
const sizes = {
  "text-lead": "1.0625rem", "text-body": "0.9375rem", "text-small": "0.8125rem",
  "weight-body": "400", "weight-strong": "700", "leading-body": "1.6",
};

const mark = "inset 0 0 0 1px var(--color-ink)";

export const theme: Theme = {
  slug: "terminal",
  order: 3,
  name: "Terminal",
  otherNames: ["CLI", "TUI", "Console", "Command line", "Hacker"],
  mood: "technical",
  traits: ["terminal", "monospace", "console", "command", "keyboard", "developer", "code", "tmux", "characters"],
  goodFor: ["marketing", "product", "portfolio"],
  summary: "A command line you can type into.",
  accent: [0.84, 0.18, 152],
  baseTones: [voidTone, midnight, amber, paper],
  types: [
    {
      id: "console",
      name: "Console",
      families: ["JetBrains Mono"],
      tokens: {
        ...sizes,
        "font-display": code, "font-body": code,
        "text-display": "clamp(2.25rem, 4.9vw, 4.5rem)", "text-title": "clamp(1.5rem, 2.4vw, 2.25rem)", "text-heading": "1rem",
        "weight-display": "800", "weight-heading": "700", "leading-display": "1.08", "tracking-display": "-0.04em",
      },
    },
    {
      id: "teletype",
      name: "Teletype",
      families: ["IBM Plex Mono"],
      tokens: {
        ...sizes,
        "font-display": plex, "font-body": plex,
        "text-display": "clamp(2.25rem, 4.8vw, 4.375rem)", "text-title": "clamp(1.5rem, 2.3vw, 2.125rem)", "text-heading": "1rem",
        "weight-display": "700", "weight-heading": "700", "leading-display": "1.1", "tracking-display": "-0.03em",
      },
    },
    {
      id: "tube",
      name: "Tube",
      families: ["VT323", "IBM Plex Mono"],
      tokens: {
        ...sizes,
        "font-display": '"VT323", ui-monospace, monospace', "font-body": plex,
        "text-display": "clamp(3.25rem, 7.4vw, 6rem)", "text-title": "clamp(2.25rem, 3.6vw, 3.25rem)", "text-heading": "1.375rem",
        "weight-display": "400", "weight-heading": "400", "leading-display": "0.92", "tracking-display": "0em",
      },
    },
  ],
  corners: [
    { id: "cell", name: "Cell", tokens: { "radius-control": "0rem", "radius-card": "0rem", "radius-large": "0rem", "radius-pill": "0rem" } },
    { id: "nicked", name: "Nicked", tokens: { "radius-control": "0.125rem", "radius-card": "0.1875rem", "radius-large": "0.25rem", "radius-pill": "0.125rem" } },
    { id: "eased", name: "Eased", tokens: { "radius-control": "0.375rem", "radius-card": "0.5rem", "radius-large": "0.75rem", "radius-pill": "0.375rem" } },
  ],
  densities: [
    { id: "standard", name: "80 by 24", tokens: { "space-xs": "0.375rem", "space-sm": "0.75rem", "space-md": "0.75rem", "space-lg": "1.5rem", "space-xl": "2.25rem", "space-2xl": "3rem", "space-section": "clamp(3rem, 7vw, 6rem)", "control-height": "2.75rem" } },
    { id: "dense", name: "132 columns", tokens: { "space-xs": "0.1875rem", "space-sm": "0.375rem", "space-md": "0.75rem", "space-lg": "0.75rem", "space-xl": "1.5rem", "space-2xl": "2.25rem", "space-section": "clamp(1.5rem, 4vw, 3rem)", "control-height": "2.75rem" } },
    { id: "double", name: "Double spaced", tokens: { "space-xs": "0.75rem", "space-sm": "0.75rem", "space-md": "1.5rem", "space-lg": "2.25rem", "space-xl": "3rem", "space-2xl": "4.5rem", "space-section": "clamp(4.5rem, 10vw, 9rem)", "control-height": "3rem" } },
  ],
  motions: [
    { id: "typed", name: "Typed", tokens: { "duration-press": "0ms", "duration-quick": "120ms", "duration-move": "300ms", "duration-scene": "900ms", "duration-hold": "600ms", "ease-out": "steps(4, end)", "ease-spring": "steps(12, end)", "terminal-char": "34ms", "terminal-line": "55ms", "terminal-turn": "0.7" } },
    { id: "instant", name: "Instant", tokens: { "duration-press": "0ms", "duration-quick": "0ms", "duration-move": "0ms", "duration-scene": "0ms", "duration-hold": "400ms", "ease-out": "step-end", "ease-spring": "step-end", "terminal-char": "0ms", "terminal-line": "0ms", "terminal-turn": "0.7" } },
    { id: "modem", name: "Slow line", tokens: { "duration-press": "60ms", "duration-quick": "300ms", "duration-move": "700ms", "duration-scene": "2200ms", "duration-hold": "900ms", "ease-out": "steps(3, end)", "ease-spring": "steps(24, end)", "terminal-char": "95ms", "terminal-line": "170ms", "terminal-turn": "0.35" } },
  ],
  tokens: {
    "border-width": "1px",
    "layout-width": "90rem",
    "layout-side": "24ch",
    // No depth: a line round a box, and under a dialog one hard block.
    "shadow-control": "inset 0 0 0 1px var(--color-edge)",
    "shadow-raised": "0 0 0 1px var(--color-edge)",
    "shadow-floating": "0 0 0 1px var(--color-ground), 0.75rem 0.75rem 0 1px var(--color-shadow)",
    "shadow-sunken": "inset 0 0 0 1px var(--color-line)",
    "shadow-pressed": mark,
  },
  locks: {
    corners: "A character cell has no rounded corner: a box drawn in cells meets itself square.",
  },
};
