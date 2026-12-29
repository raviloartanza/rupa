// The routes of one theme's pages. Each theme has a layout of its own (themes/register.mts),
// which imports its typefaces, so that the dock can set the theme's name in each pair, and
// which holds the page and its dock while its pages change beneath it: the route of each page
// only names it.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PAGE_WORDS, themeAddress, type Page } from "../../engine/pages";
import { previewsOf, themeBySlug } from "../../themes";
import { ThemePage } from "./theme-page";

export function themeMetadata(slug: string, page: Page = "landing"): Metadata {
  const { name } = themeBySlug(slug)!;
  const description = `${name}: a living look for your app. Make it yours, and give your coding agent the prompt that builds it.`;
  const url = themeAddress(slug, page);
  const title = page === "landing" ? name : `${name} ${PAGE_WORDS[page].toLowerCase()}`;
  return { title, description, alternates: { canonical: url }, openGraph: { type: "website", siteName: "Rupa", title: `${title} | Rupa`, description, url } };
}

/** `guide` and `dashboard`: the theme has these pages beside its landing page. */
export function ThemeRoute({ slug, guide, dashboard, children }: { slug: string; guide?: boolean; dashboard?: boolean; children?: ReactNode }) {
  return (
    <>
      <ThemePage theme={themeBySlug(slug)!} previews={previewsOf(slug)} guide={guide} dashboard={dashboard} />
      {children}
    </>
  );
}
