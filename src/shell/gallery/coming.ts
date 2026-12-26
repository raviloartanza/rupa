// The script that keeps the served grid from being seen where the canvas is about to take
// over (PRD, FR-03), or the script is about to narrow it. The server reads this file.
import { SOFTWARE } from "../../frame/capability";

/** Set once the lights have come on, which they do only on a first visit. */
export const SEEN_KEY = "rupa.seen";

/**
 * Runs in the head, before the first paint. On the gallery of a device that will draw the
 * canvas, and at an address that asks for some themes, it marks the root, and gallery.css
 * then keeps the served grid out of sight: the served page holds every theme, and narrowed
 * in sight it would move what is about to be pressed. It reads the stored value and the
 * address only to compare them (docs/SECURITY.md, Review Checklist).
 */
export const comingScript = `try{if(location.pathname==="/"){var d=document.documentElement;if(/[?&](q|kind|mood|tone)=[^&]/.test(location.search))d.dataset.asked="";var s=localStorage,c=navigator.connection;if(!matchMedia("(forced-colors: active)").matches&&!(c&&c.saveData)){var g=document.createElement("canvas").getContext("webgl2");if(g){var i=g.getExtension("WEBGL_debug_renderer_info"),n=String(g.getParameter(i?i.UNMASKED_RENDERER_WEBGL:g.RENDERER)),l=g.getExtension("WEBGL_lose_context");if(l)l.loseContext();if(window.__rupaGraphicsCard===true||!${SOFTWARE}.test(n)){d.dataset.canvas="coming";if(!s.getItem("${SEEN_KEY}"))d.dataset.first=""}}}}}catch(e){}`;
