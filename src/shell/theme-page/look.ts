// The look of a theme's page: from this browser's storage, else the default, and back to it;
// the page's address carries none (docs/ARCHITECTURE.md, Data Flow). Storage is as untrusted
// as an address, so it goes through the engine's one parser.
import { lookToParams, parseLook } from "../../engine/look";
import type { Look, Theme } from "../../engine/types";

export const lookKey = (slug: string) => `rupa.look.${slug}`;
/** Beside a look that is not the default: its ground, which its page opens on, and its dark,
    which the way in needs before the look is read. */
export const groundKey = (slug: string) => `rupa.ground.${slug}`;
export const darkKey = (slug: string) => `rupa.dark.${slug}`;

/** The form `formatOklch` writes. */
export const COLOUR = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/;

/** A kept colour, or nothing where it is not one as the engine writes it. */
export const readColour = (kept: string | null): string | undefined => (kept && COLOUR.test(kept) ? kept : undefined);

/** The look kept, where there is one, else the default. */
export const initialLook = (theme: Theme, kept: string | null): Look => parseLook(theme, new URLSearchParams(kept ?? ""));

/** What is kept of a look: nothing where it is the default. */
export const stored = (theme: Theme, look: Look): string | null => lookToParams(theme, look).toString() || null;

/** Run before the first paint of the shell's pages (shell/document.tsx): a theme's address
    begins on the ground it was last seen in. A constant of our own. */
export const GROUND_SCRIPT = `try{var t=location.pathname.match(/^\\/themes\\/([a-z0-9-]+)(?:\\/(?:dashboard|docs))?\\/?$/),g=t&&localStorage.getItem("${groundKey("")}"+t[1]);if(g&&/${COLOUR.source}/.test(g))document.documentElement.style.setProperty("--kept-ground",g)}catch(e){}`;
