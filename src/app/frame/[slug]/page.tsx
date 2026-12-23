// One theme on a page of its own, drawn in its default look at build time.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rule } from "@/engine/css";
import { defaultLook } from "@/engine/look";
import { resolve } from "@/engine/resolve";
import { fallbackFaces } from "@/frame/fallbacks";
import { Frame } from "@/frame/frame";
import { allThemes, themeBySlug } from "@/themes";
import { homeOf } from "@/themes/home";
import { pages } from "@/themes/views";

export const dynamicParams = false;

export function generateStaticParams() {
  return allThemes.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/frame/[slug]">): Promise<Metadata> {
  return { title: `${themeBySlug((await params).slug)?.name} theme` };
}

export default async function FramePage({ params }: PageProps<"/frame/[slug]">) {
  const theme = themeBySlug((await params).slug);
  if (!theme) notFound();
  const Page = pages[theme.slug];
  // The stylesheet is read as it is written, the very text the prompt carries.
  const recipes = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), homeOf(theme.slug).code, "recipes.css"), "utf8");

  return (
    <>
      {/* After the faces next/font declares, so that these win over them. */}
      <style>{fallbackFaces(theme)}</style>
      <style>{rule(":root", resolve(theme, defaultLook(theme)))}</style>
      <style>{recipes}</style>
      <Frame theme={theme}>
        <Page />
      </Frame>
    </>
  );
}
