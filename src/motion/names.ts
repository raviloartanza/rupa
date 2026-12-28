// The durations and curves of DESIGN.md (Motion) under its names. tokens.css holds the
// same ones for what CSS moves; a test keeps the two alike.

/** Seconds. */
export const DURATION = { press: 0.16, small: 0.36, breathe: 0.6, dive: 0.7, light: 0.9, fly: 1.3 } as const;

/** A body draws in "a little shorter" than it breathes out (DESIGN.md, Navbar). */
export const OUT = DURATION.breathe * 0.8;

/** The four numbers of a cubic-bezier. */
export const CURVE = {
  settle: "0.35, 0.3, 0.1, 1",
  travel: "0.6, 0, 0.25, 1",
} as const;

/** Gathering: each thing starts this long after the one before, and the last no later. */
export const GATHER = { each: 0.025, most: 0.4 } as const;
