// One view of one theme on a page of its own, drawn in its default cut at build time.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppScreen } from "@/app-screen/app-screen";
import { rule } from "@/engine/css";
import { resolve } from "@/engine/resolve";
import { defaultSettings } from "@/engine/settings";
import { fallbackFaces } from "@/frame/fallbacks";
import { Frame } from "@/frame/frame";
import { themeBySlug, themes } from "@/themes";
import { views } from "@/themes/views";

const VIEWS = { landing: "landing page", app: "application screen" };

export const dynamicParams = false;

export function generateStaticParams() {
  return themes.flatMap(({ slug }) => Object.keys(VIEWS).map((view) => ({ slug, view })));
}

export async function generateMetadata({ params }: PageProps<"/frame/[slug]/[view]">): Promise<Metadata> {
  const { slug, view } = await params;
  return { title: `${themeBySlug(slug)?.name} ${VIEWS[view as keyof typeof VIEWS]}` };
}

export default async function FramePage({ params }: PageProps<"/frame/[slug]/[view]">) {
  const { slug, view } = await params;
  const theme = themeBySlug(slug);
  if (!theme) notFound();
  const { Landing, slots } = views[slug];
  // The stylesheet is read as it is written, the very text the prompt carries.
  const recipes = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "src/themes", theme.slug, "recipes.css"), "utf8");

  return (
    <>
      {/* After the faces next/font declares, so that these win over them. */}
      <style>{fallbackFaces(theme)}</style>
      <style>{rule(":root", resolve(theme, defaultSettings(theme)))}</style>
      <style>{recipes}</style>
      <Frame theme={theme}>{view === "app" ? <AppScreen slots={slots} /> : <Landing />}</Frame>
    </>
  );
}
