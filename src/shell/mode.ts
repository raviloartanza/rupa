// The mode (PRD, FR-24): Day, Evening, or System, which is the default. A chosen mode is
// an attribute on the root that tokens.css turns into a color-scheme.

export type Mode = "day" | "evening" | "system";

export const MODE_KEY = "rupa.mode";

export const readMode = (stored: unknown): Mode => (stored === "day" || stored === "evening" ? stored : "system");

/** From System first to the light the system is not showing, so that a pull is seen. */
export function nextMode(mode: Mode, systemDark: boolean): Mode {
  const [other, same]: Mode[] = systemDark ? ["day", "evening"] : ["evening", "day"];
  return mode === "system" ? other : mode === other ? same : "system";
}

/**
 * Runs in the head, before the first paint. Its one input is the stored mode, compared
 * with the two known values (docs/SECURITY.md, Review Checklist).
 */
export const MODE_SCRIPT = `try{var m=localStorage.getItem("${MODE_KEY}");if(m==="day"||m==="evening")document.documentElement.dataset.mode=m}catch(e){}`;
