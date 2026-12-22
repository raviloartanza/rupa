// The themes of the gallery. A theme is added with its folder here, its views in
// views.ts, its modules in modules.ts, and its typefaces in fonts.ts.
import type { Theme } from "../engine/types";
import { theme as claymorphism } from "./claymorphism/theme";

export const themes: Theme[] = [claymorphism];

export const themeBySlug = (slug: string) => themes.find((theme) => theme.slug === slug);
