// The durations and curves of DESIGN.md (Motion) under its names. tokens.css holds the
// same ones for what CSS moves; a test keeps the two alike.
import { TEMPO, tempoed } from "../tempo";

/** Seconds. */
export const DURATION = tempoed({ press: 0.16, small: 0.36, breathe: 0.6, light: 0.9, fly: 1.3 });

/** The four numbers of a cubic-bezier. */
export const CURVE = {
  settle: "0.35, 0.3, 0.1, 1",
  travel: "0.6, 0, 0.25, 1",
} as const;

/** The longest the grid waits for the panels to fly into its places, in milliseconds: the
    flight, the grid's own way out before it, and room for a slow device. */
export const MORPH_AT_MOST = (DURATION.fly + 2 * DURATION.small) * 1000 + 1200;

/** Gathering: each thing starts this long after the one before, and the last no later. */
export const GATHER = tempoed({ each: 0.025, most: 0.4 });

// The CSS durations of the same names, at a tempo the owner is trying (src/tempo.ts).
if (TEMPO !== 1) {
  const names = Object.entries(DURATION).map(([name, seconds]) => `--transition-duration-${name}:${Math.round(seconds * 1000)}ms`);
  document.head.append(Object.assign(document.createElement("style"), { textContent: `:root{--tempo:${TEMPO};${names.join(";")}}` }));
}
