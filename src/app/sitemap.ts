import type { MetadataRoute } from "next";
import { SITE_URL } from "@/site";
import { themes } from "@/themes";

// docs/ARCHITECTURE.md, Hosting: the gallery and the theme pages, and no frame.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...themes.map((theme) => `/themes/${theme.slug}`)].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
