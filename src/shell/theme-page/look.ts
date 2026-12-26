// The look of a theme's page: from the address, else from this browser's storage, else the
// default; and back to both (docs/ARCHITECTURE.md, Data Flow). Storage is as untrusted as
// an address, so both go through the engine's one parser.
import { lookToParams, parseLook } from "../../engine/look";
import type { Look, Theme } from "../../engine/types";

export const lookKey = (slug: string) => `rupa.look.${slug}`;
/** Beside a look that is not the default: its ground, which the way in needs before the look is read. */
export const groundKey = (slug: string) => `rupa.ground.${slug}`;

/** The form `formatOklch` writes. */
export const GROUND = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/;

/** A kept ground, or nothing where it is not a colour as the engine writes one. */
export const readGround = (kept: string | null): string | undefined => (kept && GROUND.test(kept) ? kept : undefined);

/** An address that names any part of a look is a look someone chose to share. */
export function initialLook(theme: Theme, search: string, kept: string | null): Look {
  const address = new URLSearchParams(search);
  const named = ["palette", "own", "pair"].some((name) => address.has(name));
  return parseLook(theme, named ? address : new URLSearchParams(kept ?? ""));
}

/** What is kept of a look: nothing where it is the default. */
export const stored = (theme: Theme, look: Look): string | null => lookToParams(theme, look).toString() || null;

/** The theme's page in this look, as a path. */
export function addressOf(theme: Theme, look: Look): string {
  const params = stored(theme, look);
  return `/themes/${theme.slug}${params ? `?${params}` : ""}`;
}

/** Run before the first paint of the shell's pages (shell/document.tsx): a theme's address
    begins on the ground it was last seen in. A constant of our own. */
export const GROUND_SCRIPT = `try{var t=location.pathname.match(/^\\/themes\\/([a-z0-9-]+)\\/?$/),g=t&&localStorage.getItem("${groundKey("")}"+t[1]);if(g&&/${GROUND.source}/.test(g))document.documentElement.style.setProperty("--kept-ground",g)}catch(e){}`;
