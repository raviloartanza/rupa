// A theme's fitting room (PRD, FR-07), at an address of its own.
import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { panelOf } from "@/shell/gallery/query";
import { Room } from "@/shell/room/room";
import { themeBySlug, themes } from "@/themes";
// The faces of every theme: the type labels are set in their own pairs. A face is fetched
// only when something is set in it.
import "@/themes/views";

export const dynamicParams = false;

export function generateStaticParams() {
  return themes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/themes/[slug]">, parent: ResolvingMetadata): Promise<Metadata> {
  const theme = themeBySlug((await params).slug);
  if (!theme) return {};
  // A link to a fitting room says which theme it leads to.
  return {
    title: theme.name,
    description: theme.summary,
    openGraph: {
      // The shell's picture stays: a page's own card would otherwise take it away.
      images: (await parent).openGraph?.images,
      type: "website",
      siteName: "Rupa",
      title: `${theme.name} | Rupa`,
      description: `${theme.name}: ${theme.summary} Try it on, alter it, and take its prompt.`,
      url: `/themes/${theme.slug}`,
    },
  };
}

export default async function ThemePage({ params }: PageProps<"/themes/[slug]">) {
  const theme = themeBySlug((await params).slug);
  if (!theme) notFound();
  return <Room key={theme.slug} theme={theme} panels={themes.map(panelOf)} />;
}
