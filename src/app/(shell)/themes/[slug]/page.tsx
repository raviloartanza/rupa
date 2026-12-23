import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThemePage } from "@/shell/theme-page/theme-page";
import { allThemes, previewsOf, themeBySlug } from "@/themes";
// The faces of every pair, so that the dock can set the theme's name in each.
import "@/themes/fonts.gen";

export const dynamicParams = false;

export function generateStaticParams() {
  return allThemes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/themes/[slug]">): Promise<Metadata> {
  const theme = themeBySlug((await params).slug);
  if (!theme) return {};
  const title = theme.name;
  const description = `${theme.name}: a living look for your app. Make it yours, and give your coding agent the prompt that builds it.`;
  const url = `/themes/${theme.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { type: "website", siteName: "Rupa", title: `${title} | Rupa`, description, url } };
}

export default async function Page({ params }: PageProps<"/themes/[slug]">) {
  const theme = themeBySlug((await params).slug);
  if (!theme) notFound();
  return <ThemePage theme={theme} previews={previewsOf(theme.slug)} />;
}
