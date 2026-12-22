// The durations and curves of DESIGN.md (Motion) under its names. tokens.css holds the
// same ones for what CSS moves; a test keeps the two alike.

/** Seconds. */
export const DURATION = { press: 0.12, small: 0.24, sheet: 0.48, scene: 0.9 } as const;

/** The four numbers of a cubic-bezier. */
export const CURVE = {
  settle: "0.16, 1, 0.3, 1",
  gather: "0.7, 0, 0.84, 0",
  shears: "0.65, 0, 0.15, 1",
} as const;

/** A group starts 40 ms apart, and never takes more than 400 ms to start. */
export const STAGGER = { each: 0.04, most: 0.4 };
export const stagger = (count: number) => Math.min(STAGGER.each, STAGGER.most / Math.max(count - 1, 1));

// DESIGN.md (Effects).
/** Between one panel and the next as they are rearranged. */
export const REARRANGE_EACH = 0.025;
/** How far a panel is lifted off a rail, or let down onto one, in pixels. */
export const LIFT = 40;
/** How far behind its neighbour a panel swings. */
export const PANEL_LAG = 0.03;
/** How long "Pick for me" runs. */
export const PICK_RUN = 1.6;

/** A tape snapping back into its case: home, one bounce, home. */
export const SNAP = "M0,0 C0.5,0 0.6,1 0.72,1 0.8,0.88 0.9,0.88 1,1";
/** The furthest the hem of a panel's cloth trails its hanger, as a share of its width. */
export const BEND = 0.18;
/** How near the pointer has to be for the highlight on the metal to follow it, in pixels. */
export const LIGHT_REACH = 400;
/** How far ahead of the stitches the needle of the seam runs, in pixels. */
export const NEEDLE_LEAD = 24;
