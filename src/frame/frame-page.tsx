// One theme on a page of its own, drawn in its default look at build time. Each theme has a
// route of its own (themes/register.mts), which imports its typefaces and hands its page here,
// with the specimens of its guide where it has them.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ComponentType, ReactNode } from "react";
import { rule } from "../engine/css";
import { defaultLook } from "../engine/look";
import { resolve } from "../engine/resolve";
import { themeBySlug } from "../themes";
import { homeOf } from "../themes/home";
import { fallbackFaces } from "./fallbacks";
import { Frame } from "./frame";
import { Guide } from "./guide/guide";
import { withStates } from "./guide/states";
import type { Specimens } from "./guide/types";

export const frameMetadata = (slug: string): Metadata => ({ title: `${themeBySlug(slug)!.name} theme` });

const read = (path: string) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), path), "utf8");

export function FramePage({ slug, Page, specimens }: { slug: string; Page: ComponentType<{ guide?: ReactNode }>; specimens?: Specimens }) {
  const theme = themeBySlug(slug)!;
  // The stylesheet is read as it is written, the very text the prompt carries. A guide shows
  // states side by side, so there its copy also answers an attribute as it answers a pointer.
  const recipes = read(`${homeOf(slug).code}/recipes.css`);

  return (
    <>
      {/* After the faces next/font declares, so that these win over them. */}
      <style>{fallbackFaces(theme)}</style>
      <style>{rule(":root", resolve(theme, defaultLook(theme)))}</style>
      <style>{specimens ? withStates(recipes) : recipes}</style>
      {/* The guide's plan, then the theme's dress of it. Neither is part of the look. */}
      {specimens && <style>{`${read("src/frame/guide/guide.css")}\n${read(`${homeOf(slug).code}/dress.css`)}`}</style>}
      <Frame theme={theme}>
        <Page guide={specimens && <Guide theme={theme} specimens={specimens} />} />
      </Frame>
    </>
  );
}
