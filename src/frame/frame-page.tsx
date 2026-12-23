// One theme on a page of its own, drawn in its default look at build time. Each theme has a
// route of its own (themes/register.mts), which imports its typefaces and hands its page here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ComponentType } from "react";
import { rule } from "../engine/css";
import { defaultLook } from "../engine/look";
import { resolve } from "../engine/resolve";
import { themeBySlug } from "../themes";
import { homeOf } from "../themes/home";
import { fallbackFaces } from "./fallbacks";
import { Frame } from "./frame";

export const frameMetadata = (slug: string): Metadata => ({ title: `${themeBySlug(slug)!.name} theme` });

export function FramePage({ slug, Page }: { slug: string; Page: ComponentType }) {
  const theme = themeBySlug(slug)!;
  // The stylesheet is read as it is written, the very text the prompt carries.
  const recipes = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), homeOf(slug).code, "recipes.css"), "utf8");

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
