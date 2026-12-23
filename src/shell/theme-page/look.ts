// The look of a theme's page: from the address, else from this browser's storage, else the
// default; and back to both (docs/ARCHITECTURE.md, Data Flow). Storage is as untrusted as
// an address, so both go through the engine's one parser.
import { lookToParams, parseLook } from "../../engine/look";
import type { Look, Theme } from "../../engine/types";

export const lookKey = (slug: string) => `rupa.look.${slug}`;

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
