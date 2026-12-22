// The themes of the gallery, in the order each one's data gives. A theme is added by its
// folder here and its prose in content/themes/: register.mts writes the lists from the
// folders, for this file, views.ts, and modules.ts.
import type { Theme } from "../engine/types";
import { found } from "./list.gen";

export const themes: Theme[] = [...found].sort((a, b) => a.order - b.order);

export const themeBySlug = (slug: string) => themes.find((theme) => theme.slug === slug);
