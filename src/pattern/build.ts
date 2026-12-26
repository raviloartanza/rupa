// The pattern of a theme: everything its prompt needs that no look changes, read from the
// theme's own files and from its page as it renders. Runs at build time and in tests.
import { existsSync, readFileSync } from "node:fs";
import { parse } from "acorn";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { lean } from "../engine/document";
import { fit } from "../engine/prompt";
import { outline } from "../engine/outline";
import { checklist, sections } from "../engine/prose";
import { PART_TITLES, PARTS, type FileEntry, type Pattern, type Theme } from "../engine/types";
import { unreadTokens } from "../engine/unused";
import { fallbackFace } from "../frame/fallbacks";
import type { Specimens } from "../frame/guide/types";
import { homeOf } from "../themes/home";

const project = new URL("../../", import.meta.url);
const at = (path: string) => new URL(path, project);
const read = (path: string) => readFileSync(at(path), "utf8");
/** What starts a scene, as the frame runs it, in the order one module needs it. */
const START = ["src/frame/capability.js", "src/frame-rate.js", "src/frame/start-scene.js"];
/** What every theme's script shares, carried at the head of it: a theme's script may import it, and nothing else. */
const SHARED = "src/frame/move.js";
/**
 * What a prompt leaves out of those files: their imports, which one module has no use for, and
 * their doc comments, which type and describe for this project what a stranger's agent copies as
 * it stands and calls as the prose says. The comments on their lines stay.
 */
const NOT_CARRIED = /^import .*\n|^ *\/\*\*[\s\S]*?\*\/\n|\/\*\* [^\n]*?\*\/ /gm;
/** No agent needs the space after a stylesheet's punctuation either; comments and strings stay as written. */
const tight = (css: string) => css.replace(/(\/\*[\s\S]*?\*\/|"[^"]*")|;? +(?=\})|([{:;,]) +/g, (_, kept, mark) => kept ?? mark ?? "");

/**
 * Nor after a script's punctuation: of its spaces only those stay that keep two words or two signs
 * apart. Words, comments, strings, and lines stay as written.
 */
export function dense(script: string) {
  const found: { start: number; end: number }[] = [];
  parse(script, { ecmaVersion: "latest", sourceType: "module", onToken: (token) => found.push(token), onComment: (_block, _text, start, end) => found.push({ start, end }) });
  found.sort((one, two) => one.start - two.start);
  let out = "";
  let last = 0;
  for (const { start, end } of found) {
    // The end of the file is a token of no length.
    if (start === end) continue;
    const gap = script.slice(last, start);
    const [before, after] = [out.at(-1) ?? "", script[start]];
    // Two words run into one; `+ +`, `- -`, `/ /`, `/ *`, `< !`, and `1 .` would read as something else.
    const needed = (WORD.test(before) && WORD.test(after)) || (before === after && "+-/".includes(after)) || ["/*", "<!"].includes(before + after) || (after === "." && /\d/.test(before));
    out += gap.includes("\n") ? "\n" : gap && needed ? " " : "";
    out += script.slice(start, end);
    last = end;
  }
  return out;
}
const WORD = /[\p{L}\p{N}_$#\\]/u;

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

/** Each component's outline, taken from its example alone. */
async function partsOf(slug: string, code: string): Promise<Pattern["outlines"]["parts"]> {
  const { parts } = await specimensOf(slug);
  return Object.fromEntries(PARTS.map((part) => [part, outline(renderToStaticMarkup(parts[part]?.example), code).parts[part] ?? ""]));
}

export async function buildPattern(theme: Theme): Promise<Pattern> {
  const home = homeOf(theme.slug);
  const [recipes, motion, scene] = [read(`${home.code}/recipes.css`), read(`${home.code}/motion.js`), readIfThere(`${home.code}/scene.js`)];
  const files = JSON.parse(readIfThere(`${home.files}/files.json`) || "[]") as FileEntry[];
  const script = `${read(SHARED)}\n${carried(motion).replace(/^import .*\n/gm, "")}`;
  const code = [recipes, script, scene].join("\n");
  const { Components = "", Checks = "", ...prose } = sections(read(home.prose));
  const notes = sections(Components, 3);
  const has = { files: files.length > 0, scene: scene !== "" };
  const shared = (name: string) => fit(read(`content/prompt/${name}.md`).trim(), has);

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
      checks: checklist(shared("checks")).filter(Boolean),
    },
    // The page is the hero and the story: the guide's arrangement is not the look.
    outlines: { page: outline(await markupOf(theme.slug), code).page, parts: await partsOf(theme.slug, code) },
    recipes: tight(lean(unwired(recipes))),
    motion: dense(lean(script)),
    scene: dense(lean(carried(scene))),
    start: scene ? dense(lean(START.map((path) => read(path).replace(NOT_CARRIED, "").trim()).join("\n"))) : "",
    files,
    faces: facesOf(theme),
  };
}
