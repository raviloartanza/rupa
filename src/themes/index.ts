// The themes, in the order each one's data gives. A theme is added by its folder here and
// its prose in content/themes/: register.mts writes the lists from the folders, for this
// file, views.ts, and modules.ts.
import type { Theme } from "../engine/types";
import { found } from "./list.gen";
import { found as recorded } from "./previews.gen";

/** The looping video of a view and its first frame as a still. */
export type Preview = { video: string; still: string };
export type Previews = Partial<Record<"desktop" | "mobile", Preview>>;

/** Every theme that has a page: the fixture too, in a build that asked for it. */
export const allThemes: Theme[] = [...found].sort((a, b) => a.order - b.order);

/** The themes of the gallery. */
export const themes: Theme[] = allThemes.filter((theme) => theme.slug !== "fixture");

export const themeBySlug = (slug: string) => allThemes.find((theme) => theme.slug === slug);

export const previewsOf = (slug: string): Previews => recorded[slug] ?? {};
