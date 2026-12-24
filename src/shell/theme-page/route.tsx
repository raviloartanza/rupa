// The route of one theme's page. Each theme has a route of its own (themes/register.mts),
// which imports its typefaces, so that the dock can set the theme's name in each pair.
import type { Metadata } from "next";
import { previewsOf, themeBySlug } from "../../themes";
import { ThemePage } from "./theme-page";

export function themeMetadata(slug: string): Metadata {
  const { name } = themeBySlug(slug)!;
  const description = `${name}: a living look for your app. Make it yours, and give your coding agent the prompt that builds it.`;
  const url = `/themes/${slug}`;
  return { title: name, description, alternates: { canonical: url }, openGraph: { type: "website", siteName: "Rupa", title: `${name} | Rupa`, description, url } };
}

/** `guide`: the theme has a guide to its components, which the dock then goes to. */
export function ThemeRoute({ slug, guide }: { slug: string; guide?: boolean }) {
  return <ThemePage theme={themeBySlug(slug)!} previews={previewsOf(slug)} guide={guide} />;
}
