// The mode (PRD, FR-26): Light, Dark, or System, which is the default. A chosen mode is an
// attribute on the root that tokens.css turns into a color-scheme. The server reads this
// file, so nothing of the browser is touched as it loads.

export const MODES = ["light", "dark", "system"] as const;
export type Mode = (typeof MODES)[number];

export const MODE_KEY = "rupa.mode";

export const readMode = (stored: unknown): Mode => (stored === "light" || stored === "dark" ? stored : "system");

/**
 * Runs in the head, before the first paint. Its one input is the stored mode, compared
 * with the two known values (docs/SECURITY.md, Review Checklist).
 */
export const MODE_SCRIPT = `try{var m=localStorage.getItem("${MODE_KEY}");if(m==="light"||m==="dark")document.documentElement.dataset.mode=m}catch(e){}`;
