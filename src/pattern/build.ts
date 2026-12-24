// The pattern of a theme: everything its prompt needs that no look changes, read from the
// theme's own files and from its page as it renders. Runs at build time and in tests.
import { existsSync, readFileSync } from "node:fs";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { outline } from "../engine/outline";
import { checklist, sections } from "../engine/prose";
import { PART_TITLES, PARTS, type FileEntry, type Pattern, type Theme } from "../engine/types";
import { unreadTokens } from "../engine/unused";
import { homeOf } from "../themes/home";

const project = new URL("../../", import.meta.url);
const at = (path: string) => new URL(path, project);
const read = (path: string) => readFileSync(at(path), "utf8");
/** What starts a scene, as the frame runs it, in the order one module needs it. */
const START = ["src/frame/capability.js", "src/frame-rate.js", "src/frame/start-scene.js"];
/** A file a theme may do without. */
const readIfThere = (path: string) => (existsSync(at(path)) ? read(path) : "");

/** The markup of a theme's page, without the preload hints React adds for its pictures. */
export async function markupOf(slug: string): Promise<string> {
  const { Page } = (await import(/* @vite-ignore */ at(`${homeOf(slug).code}/page.tsx`).href)) as { Page: ComponentType };
  return renderToStaticMarkup(createElement(Page)).replace(/<link [^>]*>/g, "");
}

export async function buildPattern(theme: Theme): Promise<Pattern> {
  const home = homeOf(theme.slug);
  const [recipes, motion, scene] = [read(`${home.code}/recipes.css`), read(`${home.code}/motion.js`), readIfThere(`${home.code}/scene.js`)];
  const files = JSON.parse(readIfThere(`${home.files}/files.json`) || "[]") as FileEntry[];
  const code = [recipes, motion, scene].join("\n");
  const { Components = "", Checks = "", ...prose } = sections(read(home.prose));
  const notes = sections(Components, 3);
  const shared = (name: string) => read(`content/prompt/${name}.md`).trim();

  return {
    slug: theme.slug,
    name: theme.name,
    summary: prose.Overview.split(/(?<=\.)\s/)[0],
    prose,
    notes: Object.fromEntries(PARTS.map((part) => [part, notes[PART_TITLES[part]] ?? ""])),
    checks: checklist(Checks),
    unused: unreadTokens(theme, code),
    shared: {
      task: shared("task"),
      download: shared("download"),
      outline: shared("outline"),
      components: shared("components"),
      motion: shared("motion"),
      scene: shared("scene"),
      start: shared("start"),
      still: shared("still"),
      techniques: shared("techniques"),
      build: shared("build"),
      checks: checklist(shared("checks")),
    },
    outlines: outline(await markupOf(theme.slug), code),
    recipes,
    motion,
    scene,
    start: scene ? START.map((path) => read(path).replace(/^import .*\n/gm, "").trim()).join("\n\n") : "",
    files,
  };
}
