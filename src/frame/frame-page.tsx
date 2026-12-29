// One theme on a page of its own, drawn in its default look at build time. Each theme has
// routes of its own (themes/register.mts), which import its typefaces and hand a page here,
// with the specimens of its guide where it has them. A route holds all the theme's pages, each
// in an element of its own, one in view: the page it is of and the guide are drawn here, and
// the other page, where there is a dashboard, is fetched by the frame when it is wanted.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { ComponentType } from "react";
import { rule } from "../engine/css";
import { defaultLook } from "../engine/look";
import { pagesOf, type Page as PageName } from "../engine/pages";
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

/** `entry`: the page in view at first. `Page`: the dashboard where that is the entry, else the landing page. */
export function FramePage({ slug, entry = "landing", Page, specimens, dashboard }: { slug: string; entry?: PageName; Page: ComponentType; specimens?: Specimens; dashboard?: boolean }) {
  const theme = themeBySlug(slug)!;
  // The stylesheet is read as it is written, the very text the prompt carries. A guide shows
  // states side by side, so there its copy also answers an attribute as it answers a pointer.
  const recipes = read(`${homeOf(slug).code}/recipes.css`);
  const pages = pagesOf({ dashboard, docs: !!specimens });
  const drawn: PageName = entry === "dashboard" ? "dashboard" : "landing";

  return (
    <>
      {/* After the faces next/font declares, so that these win over them. */}
      <style>{fallbackFaces(theme)}</style>
      <style>{rule(":root", resolve(theme, defaultLook(theme)))}</style>
      <style>{specimens ? withStates(recipes) : recipes}</style>
      {/* The guide's plan, then the theme's dress of it. Neither is part of the look. */}
      {specimens && <style>{`${read("src/frame/guide/guide.css")}\n${read(`${homeOf(slug).code}/dress.css`)}`}</style>}
      <Frame theme={theme} entry={entry} pages={pages.join(" ")}>
        {pages.map((page) => (
          <div key={page} data-page={page} hidden={page !== entry}>
            {page === "docs" ? (
              <main>
                {specimens!.ground}
                <Guide theme={theme} specimens={specimens!} />
              </main>
            ) : (
              page === drawn && <Page />
            )}
          </div>
        ))}
      </Frame>
    </>
  );
}
