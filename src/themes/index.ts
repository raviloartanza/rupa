// The themes of the gallery. A theme is added with its folder here, its views in
// views.ts, its modules in modules.ts, and its typefaces in fonts.ts.
import type { Theme } from "../engine/types";
import { theme as artDeco } from "./art-deco/theme";
import { theme as blueprint } from "./blueprint/theme";
import { theme as claymorphism } from "./claymorphism/theme";
import { theme as hardware } from "./hardware/theme";
import { theme as japandi } from "./japandi/theme";
import { theme as retroOs } from "./retro-os/theme";
import { theme as swiss } from "./swiss/theme";
import { theme as terminal } from "./terminal/theme";

export const themes: Theme[] = [claymorphism, retroOs, terminal, swiss, hardware, japandi, blueprint, artDeco];

export const themeBySlug = (slug: string) => themes.find((theme) => theme.slug === slug);
