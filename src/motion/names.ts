// The durations and curves of DESIGN.md (Motion) under its names. tokens.css holds the
// same ones for what CSS moves; a test keeps the two alike.

/** Seconds. */
export const DURATION = { press: 0.12, small: 0.24, breathe: 0.42, light: 0.6, fly: 0.9 } as const;

/** The four numbers of a cubic-bezier. */
export const CURVE = {
  settle: "0.16, 1, 0.3, 1",
  travel: "0.7, 0, 0.2, 1",
} as const;

/** The contents of a breathing bar fade in this far apart (DESIGN.md, Effects). */
export const BREATHE_EACH = 0.03;

/** Gathering: each thing starts this long after the one before, and the last no later. */
export const GATHER = { each: 0.025, most: 0.4 };
