import type { MetadataRoute } from "next";
import { SITE_URL } from "@/site";
import { themeAddress } from "@/engine/pages";
import { pagesOfTheme, themes } from "@/themes";

// docs/ARCHITECTURE.md, Hosting: the gallery and the pages of each theme, and no frame.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...themes.flatMap((theme) => pagesOfTheme(theme.slug).map((page) => themeAddress(theme.slug, page)))].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
