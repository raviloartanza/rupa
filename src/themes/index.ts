// The themes, in the order each one's data gives. A theme is added by its folder here and
// its prose in content/themes/: register.mts writes the lists from the folders, for this
// file, views.ts, and modules.ts.
import type { Page } from "../engine/pages";
import type { Theme } from "../engine/types";
import { isFixture } from "./home";
import { found } from "./list.gen";
import { found as paged } from "./pages.gen";
import { found as recorded } from "./previews.gen";

/** The looping video of a view and its first frame as a still. */
export type Preview = { video: string; still: string };
export type Previews = Partial<Record<"desktop" | "mobile", Preview>>;

/** Every theme that has a page: the fixture and its samples too, in a build that asked. */
export const allThemes: Theme[] = [...found].sort((a, b) => a.order - b.order);

/** The themes that are themes: what every theme has to hold is asked of these. */
export const themes: Theme[] = allThemes.filter((theme) => !isFixture(theme.slug));

/** What the gallery shows: the themes, and in a build with the fixture the samples of it. */
export const shown: Theme[] = allThemes.filter((theme) => theme.slug !== "fixture");

export const themeBySlug = (slug: string) => allThemes.find((theme) => theme.slug === slug);

export const previewsOf = (slug: string): Previews => recorded[slug] ?? {};

/** The theme's pages, in the dock's order: a landing page each, a dashboard and docs where it has them. */
export const pagesOfTheme = (slug: string): Page[] => paged[slug] ?? ["landing"];
