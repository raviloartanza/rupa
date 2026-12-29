// The pattern of a theme: everything its prompt needs that no look changes, read from the
// theme's own files and from its page as it renders; and the files the prompt has downloaded,
// its code among them. Runs at build time and in tests.
import { existsSync, readFileSync } from "node:fs";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fit } from "../engine/prompt";
import { outline } from "../engine/outline";
import { checklist, sections } from "../engine/prose";
import { resolve } from "../engine/resolve";
import { PART_TITLES, PARTS, type FileEntry, type Pattern, type Pictures, type PromptFile, type Theme, type Tone } from "../engine/types";
import { unreadTokens } from "../engine/unused";
import { fallbackFace } from "../frame/fallbacks";
import type { Specimens } from "../frame/guide/types";
import { homeOf } from "../themes/home";
import { promptFile } from "./files";

const project = new URL("../../", import.meta.url);
const at = (path: string) => new URL(path, project);
const read = (path: string) => readFileSync(at(path), "utf8");
/** What starts a scene, as the frame runs it, in the order one module needs it. */
const START = ["src/frame/capability.js", "src/frame-rate.js", "src/frame/start-scene.js"];
/** What every theme's script shares, carried at the head of it: a theme's script may import it, and nothing else. */
const SHARED = "src/frame/move.js";
/**
 * What the starter's file leaves out of those files: their imports, which one module has no use
 * for, and their doc comments, which type and describe for this project what a stranger's agent
 * takes as it stands and calls as the prose says. The comments on their lines stay.
 */
const NOT_CARRIED = /^import .*\n|^ *\/\*\*[\s\S]*?\*\/\n|\/\*\* [^\n]*?\*\/ /gm;

/** What a script leaves to the project that takes it: of a block between `[wiring]` and `[/wiring]`, only the words before `[code]` are carried. */
const WIRING = /^[ \t]*\/\/ \[wiring\]\n((?:[ \t]*\/\/.*\n)*?)[ \t]*\/\/ \[code\]\n[\s\S]*?\n[ \t]*\/\/ \[\/wiring\]\n/gm;
/** What only measures a scene's start, for Rupa's own measuring page: a marked block, and the calls to what it holds. */
const MEASURE = /^[ \t]*\/\/ \[measure\][\s\S]*?^[ \t]*\/\/ \[\/measure\]\n|\b(?:lap|rested)\([^()]*\);[ \t]?/gm;
export const carried = (script: string) => script.replace(WIRING, "$1").replace(MEASURE, "");
/** A stylesheet's blocks of wiring, such as the rules of a story's later steps: their words are carried, their rules are not. */
const STYLE_WIRING = /^[ \t]*\/\* \[wiring\] ?([^\n]*?) ?\*\/\n[\s\S]*?^[ \t]*\/\* \[\/wiring\] \*\/\n/gm;
export const unwired = (styles: string) => styles.replace(STYLE_WIRING, (_, words: string) => (words ? `/* ${words} */\n` : ""));

/** A file a theme may do without. */
const readIfThere = (path: string) => (existsSync(at(path)) ? read(path) : "");

/** What Google Fonts holds of each family, as next/font carries it. */
const FONTS = "node_modules/next/dist/compiled/@next/font/dist/google/font-data.json";
type FontData = Record<string, { weights: string[]; axes?: { tag: string; min: number; max: number }[] }>;

/** The typefaces a theme's stacks name, each with its weights and its stand-in. */
function facesOf(theme: Theme): Pattern["faces"] {
  const data = JSON.parse(read(FONTS)) as FontData;
  const stacks = [theme.tokens, ...theme.pairs.map((pair) => pair.tokens)]
    .flatMap((tokens) => Object.entries(tokens))
    .filter(([name]) => name.includes("font-"));
  const families = new Set(stacks.map(([, stack]) => stack.split('"')[1]).filter(Boolean));
  return Object.fromEntries(
    [...families].map((family) => {
      const { weights, axes = [] } = data[family];
      const range = axes.find((axis) => axis.tag === "wght");
      const has = range
        ? Array.from({ length: 9 }, (_, i) => (i + 1) * 100).filter((weight) => weight >= range.min && weight <= range.max)
        : weights.map(Number).filter(Boolean);
      const moved = theme.pairs.find((pair) => pair.axes?.[family])?.axes?.[family];
      return [family, { weights: has, standIn: fallbackFace(family), ...(moved && { axes: moved }) }];
    }),
  );
}

/** What a theme's guide shows: an example of each core component. Nothing else of it reaches a prompt. */
export async function specimensOf(slug: string): Promise<Specimens> {
  const { specimens } = (await import(/* @vite-ignore */ at(`${homeOf(slug).code}/specimens.tsx`).href)) as { specimens: Specimens };
  return specimens;
}

/** The markup of a theme's page, without the preload hints React adds for its pictures. */
export async function markupOf(slug: string): Promise<string> {
  const { Page } = (await import(/* @vite-ignore */ at(`${homeOf(slug).code}/page.tsx`).href)) as { Page: ComponentType };
  return renderToStaticMarkup(createElement(Page)).replace(/<link [^>]*>/g, "");
}

const hasDashboard = (slug: string) => existsSync(at(`${homeOf(slug).code}/dashboard.tsx`));

/** The markup of a theme's application screen: its dashboard where it has one, else a screen of a
    table and a form; none where it has neither. */
export async function screenOf(slug: string): Promise<string> {
  const [file, name] = hasDashboard(slug) ? ["dashboard", "Dashboard"] : ["screen", "Screen"];
  if (!existsSync(at(`${homeOf(slug).code}/${file}.tsx`))) return "";
  const written = (await import(/* @vite-ignore */ at(`${homeOf(slug).code}/${file}.tsx`).href)) as Record<string, ComponentType>;
  return renderToStaticMarkup(createElement(written[name])).replace(/<link [^>]*>/g, "");
}

/** Each component's outline, taken from its example alone. */
async function partsOf(slug: string, code: string): Promise<Pattern["outlines"]["parts"]> {
  const { parts } = await specimensOf(slug);
  return Object.fromEntries(PARTS.map((part) => [part, outline(renderToStaticMarkup(parts[part]?.example), code).parts[part] ?? ""]));
}

/** The theme's code as a user's project takes it: each file's name there, its text, and what it is. */
export function codeOf(theme: Theme): { name: string; text: string; use: string }[] {
  const home = homeOf(theme.slug);
  const [recipes, motion, scene] = [read(`${home.code}/recipes.css`), read(`${home.code}/motion.js`), readIfThere(`${home.code}/scene.js`)];
  const script = `${read(SHARED)}\n${carried(motion).replace(/^import .*\n/gm, "")}`;
  const drawn = scene
    ? [
        { name: "scene.js", text: carried(scene), use: "the scene" },
        { name: "start-scene.js", text: `${START.map((path) => read(path).replace(NOT_CARRIED, "").trim()).join("\n\n")}\n`, use: "what starts the scene" },
        { name: "stills.mjs", text: read("src/frame/stills.mjs"), use: "takes the stills of the scene" },
      ]
    : [];
  return [{ name: `${theme.slug}.css`, text: unwired(recipes), use: "the stylesheet" }, { name: "motion.js", text: script, use: "the script" }, ...drawn];
}

/** What stands at the theme's own addresses beside its pictures: its code, textures, and models. */
export function filesOf(theme: Theme): { file: PromptFile; data: Buffer | string }[] {
  const home = homeOf(theme.slug);
  const listed = JSON.parse(readIfThere(`${home.files}/files.json`) || "[]") as FileEntry[];
  return [
    ...codeOf(theme).map(({ name, text, use }) => ({ file: promptFile(name, text, use), data: text })),
    ...listed.map(({ name, use }) => {
      const data = readFileSync(at(`${home.files}/${name}`));
      return { file: promptFile(name, data, use), data };
    }),
  ];
}

/** The pictures of each palette, as the recorder wrote them down (scripts/pictures.mts). */
function picturesOf(theme: Theme): Pictures[] {
  const recorded = JSON.parse(readIfThere(`${homeOf(theme.slug).code}/pictures.json`) || "{}") as Record<string, PromptFile[]>;
  return theme.palettes.flatMap(({ id }) => {
    if (!recorded[id]) return [];
    const tokens = resolve(theme, { palette: id, pair: theme.pairs[0].id });
    return [{ palette: id, tone: tokens.scheme as Tone, accent: tokens["color-accent"], ground: tokens["color-ground"], files: recorded[id] }];
  });
}

export async function buildPattern(theme: Theme): Promise<Pattern> {
  const home = homeOf(theme.slug);
  const code = codeOf(theme);
  const readers = code.filter(({ name }) => name !== "start-scene.js" && name !== "stills.mjs").map(({ text }) => text).join("\n");
  const files = filesOf(theme).map(({ file }) => file);
  const pictures = picturesOf(theme);
  const { Components = "", Checks = "", ...prose } = sections(read(home.prose));
  const notes = sections(Components, 3);
  const scene = code.some(({ name }) => name === "scene.js");
  const has = { files: files.length > code.length, scene, pictures: pictures.length > 0 };
  const shared = (name: string) => fit(read(`content/prompt/${name}.md`).trim(), has).replaceAll("{slug}", theme.slug);

  const screen = await screenOf(theme.slug);

  return {
    slug: theme.slug,
    name: theme.name,
    summary: prose.Overview.split(/(?<=\.)\s/)[0],
    prose,
    notes: Object.fromEntries(PARTS.map((part) => [part, notes[PART_TITLES[part]] ?? ""])),
    checks: checklist(Checks),
    unused: unreadTokens(theme, readers),
    shared: {
      task: shared("task"),
      files: shared("files"),
      outline: shared("outline"),
      components: shared("components"),
      motion: shared("motion"),
      scene: shared("scene"),
      start: shared("start"),
      still: shared("still"),
      techniques: shared("techniques"),
      build: shared("build"),
      checks: checklist(shared("checks")).filter(Boolean),
    },
    // The page is the hero and the story: the guide's arrangement is not the look.
    outlines: { page: outline(await markupOf(theme.slug), readers).page, screen: screen && outline(screen, readers).page, parts: await partsOf(theme.slug, readers) },
    scene,
    dashboard: hasDashboard(theme.slug),
    files,
    pictures,
    faces: facesOf(theme),
  };
}
