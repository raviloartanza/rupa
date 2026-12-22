// The pattern of a theme: everything its prompt needs that no setting changes, read from
// the theme's own files and from its two views as they render. Runs at build time.
import { readFileSync } from "node:fs";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppScreen } from "../app-screen/app-screen";
import { COMPONENTS } from "../engine/components";
import { checklist, sections } from "../engine/prose";
import { skeleton } from "../engine/skeleton";
import { unreadTokens } from "../engine/unused";
import type { Pattern, Theme } from "../engine/types";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

/** A view's markup, without the preload hints React adds for its pictures. */
const markup = (view: ReactElement) => renderToStaticMarkup(view).replace(/<link [^>]*>/g, "");

export async function buildPattern(theme: Theme): Promise<Pattern> {
  const { Landing } = await import(`../themes/${theme.slug}/landing.tsx`);
  const { slots } = await import(`../themes/${theme.slug}/slots.tsx`);
  const [recipes, motion, object] = ["recipes.css", "motion.js", "object.js"].map((name) => read(`src/themes/${theme.slug}/${name}`));
  const files = [recipes, motion, object].join("\n");
  const app = skeleton(markup(createElement(AppScreen, { slots })), Object.fromEntries(COMPONENTS), files);
  const { Components: notes, Checks: checks, ...prose } = sections(read(`content/themes/${theme.slug}.md`));
  const shared = (name: string) => read(`content/prompt/${name}.md`).trim();

  return {
    slug: theme.slug,
    name: theme.name,
    summary: theme.summary,
    prose,
    notes: sections(notes, 3),
    checks: checklist(checks),
    shared: {
      task: shared("task"),
      outline: shared("outline"),
      components: shared("components"),
      object: shared("object"),
      build: shared("build"),
      checks: checklist(shared("checks")),
    },
    unused: unreadTokens(theme, files),
    skeletons: { landing: skeleton(markup(createElement(Landing)), {}, files).frame, app: app.frame, parts: app.parts },
    recipes,
    motion,
    object,
  };
}
