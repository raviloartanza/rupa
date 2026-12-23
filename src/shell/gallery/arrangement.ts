// Canvas or grid (PRD, FR-03), and the script that keeps the served grid from flashing
// where the canvas is about to take over. The server reads this file.
import { SOFTWARE } from "../../frame/capability";

export type Arrangement = "canvas" | "grid";

export const ARRANGEMENT_KEY = "rupa.arrangement";
/** Set once the lights have come on, which they do only on a first visit. */
export const SEEN_KEY = "rupa.seen";

/** The stored choice; else the canvas, or the grid for a visitor who asks for less motion. */
export const readArrangement = (stored: unknown, reducedMotion: boolean): Arrangement =>
  stored === "canvas" || stored === "grid" ? stored : reducedMotion ? "grid" : "canvas";

/**
 * Runs in the head, before the first paint. On the gallery of a device that will draw the
 * canvas it marks the root, and gallery.css then keeps the grid out of sight. It reads the
 * two stored values only to compare them (docs/SECURITY.md, Review Checklist).
 */
export const comingScript = `try{if(location.pathname==="/"){var s=localStorage,a=s.getItem("${ARRANGEMENT_KEY}"),m=function(q){return matchMedia(q).matches},c=navigator.connection;if(a!=="grid"&&(a==="canvas"||!m("(prefers-reduced-motion: reduce)"))&&!m("(forced-colors: active)")&&!(c&&c.saveData)){var g=document.createElement("canvas").getContext("webgl2");if(g){var i=g.getExtension("WEBGL_debug_renderer_info"),n=String(g.getParameter(i?i.UNMASKED_RENDERER_WEBGL:g.RENDERER)),l=g.getExtension("WEBGL_lose_context");if(l)l.loseContext();if(window.__rupaGraphicsCard===true||!${SOFTWARE}.test(n)){var d=document.documentElement;d.dataset.canvas="coming";if(!s.getItem("${SEEN_KEY}"))d.dataset.first=""}}}}}catch(e){}`;
