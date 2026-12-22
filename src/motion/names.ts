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
/**
 * The carry between rail and wall, in seconds; all of it fits in the scene's time. The row
 * in sight is unhooked, carried and hung again; one after the next it sets off. The rows
 * below come off from the bottom up, or go up from the top down, a row at a time.
 */
export const CARRY = {
  unhook: 0.16,
  travel: 0.5,
  hook: 0.18,
  each: 0.015,
  /** Before the carried row sets off for the wall's one rail, the rows below are coming off. */
  after: 0.06,
  off: 0.24,
  rowOff: 0.1,
  /** When the first row below starts to go up. */
  up: 0.28,
  rowUp: 0.14,
  hang: 0.38,
} as const;
/** The rail's physics: degrees a hanger swings and turns for each pixel a second it travels. */
export const LEAN = 0.006;
export const TWIST = 0.004;
/** How far behind its neighbour a panel swings. */
export const PANEL_LAG = 0.03;
/** How long "Pick for me" runs. */
export const PICK_RUN = 1.6;
/** Lift off the rail: how long the cloth takes to come off its clips before it travels. */
export const UNCLIP = 0.26;
/** The blow its hanger gets as the cloth leaves it, in degrees a second. */
export const EMPTIED = 90;
/** A locked setting tugs this many pixels, twice, when it is tried. */
export const TUG = 3;
/** A change of view closes the curtain and opens it again in this long. */
export const CURTAIN_CHANGE = 0.6;
/** The pleats to each half of the curtain, and to the one half a phone has. */
export const PLEATS = { half: 7, phone: 9 } as const;
/** The cut around the button alone, on a tablet and a phone. */
export const CUT_SHORT = 0.6;
/** The longest the curtain waits for a frame that does not say it is ready. */
export const CURTAIN_WAIT = 2;
/** A chalk pass whose old picture takes longer than this to hold, in milliseconds, twice in a row, is given up for the line alone. */
export const PASS_PATIENCE = 100;

/** A tape snapping back into its case: home, one bounce, home. */
export const SNAP = "M0,0 C0.5,0 0.6,1 0.72,1 0.8,0.88 0.9,0.88 1,1";
/** The furthest the hem of a panel's cloth trails its hanger, as a share of its width. */
export const BEND = 0.18;
/** How near the pointer has to be for the highlight on the metal to follow it, in pixels. */
export const LIGHT_REACH = 400;
/** How far ahead of the stitches the needle of the seam runs, in pixels. */
export const NEEDLE_LEAD = 24;
