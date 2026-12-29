// What every theme has to hold (docs/ARCHITECTURE.md, Testing Strategy), over every theme
// in the gallery and over the fixture. A new theme is checked by its folder alone.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { Fragment, createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transform } from "lightningcss";
import { Linter } from "eslint";
import globals from "globals";
import sharp from "sharp";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { contrast, hexToOklch } from "../engine/colour";
import { designDocument } from "../engine/document";
import { coloursOf, PAIRS } from "../engine/palette";
import { sections } from "../engine/prose";
import { prompt } from "../engine/prompt";
import { resolve } from "../engine/resolve";
import { darkOf } from "../engine/dark";
import { readColour } from "../shell/theme-page/look";
import { PREVIEWS } from "../previews";
import { KINDS, MOODS, PART_TITLES, PARTS, TOKEN_NAMES, type FileEntry, type Look, type Part, type Pattern, type Theme } from "../engine/types";
import { Guide } from "../frame/guide/guide";
import { poseOf, STATES, type Specimens, type State } from "../frame/guide/types";
import { theme as fixture } from "../../tests/fixtures/theme/theme";
import { buildPattern, codeOf, markupOf, screenOf, specimensOf } from "../pattern/build";
import { sha256 } from "../pattern/files";
import { homeOf, isFixture } from "./home";
import { themes } from ".";

const project = new URL("../../", import.meta.url);
const at = (path: string) => new URL(path, project);
const read = (path: string) => readFileSync(at(path), "utf8");
const list = (path: string) => (existsSync(at(path)) ? readdirSync(at(path)).sort() : []);

/** Google Fonts' families, all under an open licence, as the list next/font loads from. */
const GOOGLE_FONTS = Object.keys(JSON.parse(read("node_modules/next/dist/compiled/@next/font/dist/google/font-data.json")) as object);

const all: Theme[] = [...themes, fixture];

/** The browsers Vite builds for unless told otherwise, as lightningcss counts them: a whole version is its number times 65536. */
const VITE_TARGETS = { chrome: 111 << 16, edge: 111 << 16, firefox: 114 << 16, safari: (16 << 16) | (4 << 8), ios_saf: (16 << 16) | (4 << 8) };

/** The largest a preview of each view may be, and a theme's files together (NFR-08). */
const MOST = { desktop: PREVIEWS.desktop.most, mobile: PREVIEWS.mobile.most, files: 3 * 1024 ** 2, phoneFiles: 1024 ** 2 };
/** The most a prompt is, in characters, whatever the look (NFR-06). */
const PROMPT_MOST = 30_000;
// The one library, by its own entries: the WebGL renderer, the WebGPU one, its node language, and its add-ons.
const THREE = /^three(?:\/(?:webgpu|tsl|addons\/[\w./-]+))?$/;

const looks = (theme: Theme): Look[] => [
  ...theme.palettes.flatMap((palette) => theme.pairs.map((pair) => ({ palette: palette.id, pair: pair.id }))),
  { palette: { own: hexToOklch("e11d48") }, pair: theme.pairs[0].id },
  { palette: { own: hexToOklch("facc15") }, pair: theme.pairs[4].id },
  { palette: { own: hexToOklch("0b1020") }, pair: theme.pairs[1].id },
];

/** An object that answers any property and any call with another like it: a scene's materials and lights, unbuilt. */
function anything(): unknown {
  return new Proxy(function () {}, {
    get(target, key) {
      if (key === Symbol.toPrimitive) return () => 0;
      const held = target as unknown as Record<PropertyKey, unknown>;
      return key in held ? held[key] : (held[key] = anything());
    },
    apply: () => anything(),
  });
}

/** The tokens a scene's `light` reads when it is run: what it asks for, however the code came by the name. */
function readByLight(light: (set: unknown) => (tokens: Record<string, string>) => void, tokens: Record<string, string>) {
  const read = new Set<string>();
  const painted = { fillRect() {}, getImageData: () => ({ data: [0, 0, 0, 255] }) };
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => painted }) });
  try {
    light(anything())(new Proxy(tokens, { get: (all, name: string) => (read.add(name), all[name]) }));
  } finally {
    vi.unstubAllGlobals();
  }
  return [...read].sort();
}

/** The custom properties a prompt declares on `:root`. */
const declared = (text: string) =>
  new Set([...text.matchAll(/^:root \{\n([\s\S]*?)\n\}$/gm)].flatMap(([, rule]) => [...rule.matchAll(/^\s*--([\w-]+):/gm)].map(([, name]) => name)));

const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

/** A stylesheet's rules, nesting undone: each with its selectors, its own declarations, and whether it holds only under reduced motion. */
function rulesOf(styles: string) {
  type Rule = { selectors: string[]; own: string; reduced: boolean };
  const found: Rule[] = [];
  const open: Rule[] = [{ selectors: [""], own: "", reduced: false }];
  let read = "";
  for (const piece of styles.replace(/\/\*[\s\S]*?\*\//g, "").match(/"[^"]*"|[^{};"]+|[{};]/g) ?? []) {
    const around = open.at(-1)!;
    if (piece === "{") {
      const head = read.trim();
      const selectors = head.startsWith("@")
        ? around.selectors
        : head.split(/,(?![^(]*\))/).flatMap((child) => around.selectors.map((parent) => (child.includes("&") ? child.trim().replaceAll("&", parent) : `${parent} ${child.trim()}`.trim())));
      open.push({ selectors, own: "", reduced: around.reduced || head.includes("prefers-reduced-motion: reduce") });
    } else if (piece === "}" || piece === ";") {
      around.own += `${read.trim()};`;
      if (piece === "}") found.push(open.pop()!);
    } else {
      read += piece;
      continue;
    }
    read = "";
  }
  return found;
}

/** Everything a visitor reads on the page: its text nodes, and what its attributes say. */
function wordsOf(markup: string) {
  const unescape = (text: string) => text.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
  const texts = [...markup.matchAll(/>([^<>]+)</g)].map(([, text]) => unescape(text));
  const said = [...markup.matchAll(/\s(?:alt|aria-label|placeholder|title|value)="([^"]*)"/g)].map(([, text]) => unescape(text));
  return [...texts, ...said].filter((text) => /\p{L}{3}/u.test(text));
}

/** The words that are the invented application's own: its phrases, its brand, and its proper names. */
function namesOf(markup: string) {
  const texts = wordsOf(markup);
  const brand = [...markup.matchAll(/data-brand="[^"]*"[^>]*>([^<]+)</g)].map(([, name]) => name.trim());
  const phrases = texts.filter((text) => /\s/.test(text) && !/^[\d\W]+$/.test(text));
  // A capital inside a sentence marks a name; so does a capital word an attribute holds alone.
  const proper = [
    ...texts.flatMap((text) => text.split(/\s+/).slice(1).filter((word) => /^\p{Lu}\p{Ll}{3,}/u.test(word))),
    ...[...markup.matchAll(/\svalue="(\p{Lu}\p{Ll}{3,})"/gu)].map(([, word]) => word),
  ].map((word) => word.replace(/[^\p{L}'-]+$/u, ""));
  return { brand, phrases: [...new Set(phrases)], proper: [...new Set(proper)] };
}

/** Whether the text holds the word by itself, not as a part of a longer one. */
function holds(text: string, word: string) {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (!/[\w-]/.test(text.charAt(at - 1) + text.charAt(at + word.length))) return true;
  }
  return false;
}

it("has no two themes in the same place or by the same name", () => {
  expect(new Set(all.map((theme) => theme.slug)).size).toBe(all.length);
  expect(new Set(all.map((theme) => theme.order)).size).toBe(all.length);
});

// A label that every theme matches would narrow nothing when pressed (PRD, FR-05).
it.runIf(themes.length > 2)("has no filter label that matches every theme of the gallery", () => {
  for (const mood of MOODS) expect(themes.filter((theme) => theme.mood === mood).length, mood).toBeLessThan(themes.length);
  for (const kind of KINDS) expect(themes.filter((theme) => theme.kinds.includes(kind)).length, kind).toBeLessThan(themes.length);
});

describe.each(all)("$name", (theme) => {
  const home = homeOf(theme.slug);
  const source = (name: string) => (existsSync(at(`${home.code}/${name}`)) ? read(`${home.code}/${name}`) : "");
  const recipes = source("recipes.css");
  const motion = source("motion.js");
  const scene = source("scene.js");
  const code = [["recipes.css", recipes], ["motion.js", motion], ["scene.js", scene]] as const;
  // What only the guide is drawn with: never in a prompt, and held to the look's values all the same.
  const dressed = [["dress.css", source("dress.css")], ["specimens.tsx", source("specimens.tsx")], ["drawings.tsx", source("drawings.tsx")], ["screen.tsx", source("screen.tsx")], ["dashboard.tsx", source("dashboard.tsx")]] as const;
  let markup: string;
  let pattern: Pattern;
  let specimens: Specimens;
  // The code as a user's project takes it from its files.
  const taken = Object.fromEntries(codeOf(theme).map(({ name, text }) => [name, text]));
  const stylesheet = taken[`${theme.slug}.css`];
  const [script, sceneFile, starter] = [taken["motion.js"], taken["scene.js"] ?? "", taken["start-scene.js"] ?? ""];

  beforeAll(async () => {
    markup = await markupOf(theme.slug);
    pattern = await buildPattern(theme);
    specimens = await specimensOf(theme.slug);
  });

  it("has its data complete", () => {
    expect(theme.slug).toBe(theme.name.toLowerCase().replace(/ /g, "-"));
    for (const text of [theme.name, theme.application, ...theme.otherNames, ...theme.traits]) expect(text).not.toBe("");
    expect(theme.otherNames.length).toBeGreaterThan(0);
    expect(theme.traits.length).toBeGreaterThan(0);
    expect(MOODS).toContain(theme.mood);
    expect(theme.kinds.length).toBeGreaterThanOrEqual(2);
    expect(theme.kinds.length).toBeLessThanOrEqual(3);
    expect(new Set(theme.kinds).size).toBe(theme.kinds.length);
    for (const kind of theme.kinds) expect(KINDS).toContain(kind);
    expect(theme.turn).toBeGreaterThanOrEqual(0);
    expect(theme.turn).toBeLessThanOrEqual(1);
  });

  it("has five palettes and five pairs, and one native tone with at most one palette of the other", () => {
    for (const options of [theme.palettes, theme.pairs]) {
      expect(options).toHaveLength(5);
      expect(new Set(options.map((option) => option.id)).size).toBe(5);
      for (const option of options) {
        expect(option.id).toMatch(/^[a-z0-9-]+$/);
        expect(option.name).not.toBe("");
      }
    }
    expect(theme.palettes.filter((palette) => palette.tone !== theme.palettes[0].tone).length).toBeLessThanOrEqual(1);
  });

  it("resolves every look to the shared names and its own, under its slug", () => {
    for (const look of looks(theme)) {
      const tokens = resolve(theme, look);
      expect(Object.keys(tokens).filter((name) => !name.startsWith(`${theme.slug}-`)).sort()).toEqual([...TOKEN_NAMES].sort());
      for (const value of Object.values(tokens)) expect(value).toBeTruthy();
    }
    const own = theme.palettes.map((palette) => Object.keys(palette.own ?? {}).join());
    expect(new Set(own).size, "every palette names the same colours of its own").toBe(1);
    for (const name of [...Object.keys(theme.palettes[0].own ?? {}), ...Object.keys(theme.tokens).filter((key) => !TOKEN_NAMES.includes(key))]) {
      expect(name.startsWith(`${theme.slug}-`), name).toBe(true);
    }
  });

  // The shell holds these colours, under the theme's page and over the window on the way into
  // it, and keeps them in the browser.
  it("has a ground and a dark in every look, as the shell reads them back", () => {
    for (const look of looks(theme)) {
      expect(readColour(resolve(theme, look)["color-ground"])).toBeTruthy();
      expect(readColour(darkOf(theme, look))).toBeTruthy();
    }
  });

  it("keeps every pair readable in its five palettes and with any own colour", () => {
    const steps = ["00", "44", "88", "cc", "ff"];
    const own = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => ({ own: hexToOklch(r + g + b) }))));
    for (const choice of [...theme.palettes.map((palette) => palette.id), ...own]) {
      const { colours } = coloursOf(theme, choice);
      for (const [on, under, least] of PAIRS) {
        expect(contrast(colours[on], colours[under]), `${JSON.stringify(choice)}: ${on} on ${under}`).toBeGreaterThanOrEqual(least);
      }
    }
  });

  const drawn = (part: Part) => renderToStaticMarkup(specimens.parts[part]!.example);

  it("gives its guide a specimen of every core component, marked, and told in one sentence", () => {
    for (const part of PARTS) {
      const specimen = specimens.parts[part];
      expect(specimen, part).toBeDefined();
      expect(drawn(part), part).toContain(`data-part="${part}"`);
      expect(specimen!.about, part).toMatch(/[.!?]$/);
      expect(specimen!.about.split(/(?<=[.!?])\s+(?=\p{Lu})/u), `${part}: one sentence`).toHaveLength(1);
    }
    // A colour's value stands under Colours and nowhere else, and no room lists what its part is made of.
    const guide = renderToStaticMarkup(createElement(Guide, { theme, specimens }));
    const colours = guide.slice(guide.indexOf('id="guide-colours"'), guide.indexOf('id="guide-typography"'));
    expect(guide.replace(colours, "")).not.toContain("oklch(");
    expect(guide.slice(guide.indexOf('id="guide-button"'))).not.toContain("data-token");
  });

  it("shows each component in all its states, no two drawn alike", () => {
    // What assistive technology is told, where a state is one it can be told.
    const SAID: Partial<Record<State, RegExp>> = {
      disabled: /\s(?:disabled|aria-disabled)=/,
      checked: /\schecked=""/,
      invalid: /aria-invalid="true"/,
      current: /aria-current="page"/,
      busy: /aria-busy="true"|role="status"/,
    };
    for (const part of PARTS) {
      const { states, show } = specimens.parts[part]!;
      expect(states, part).toEqual(expect.arrayContaining([...STATES[part]]));
      const copies = states.map((state) => [state, renderToStaticMarkup(show(poseOf(state), state))] as const);
      expect(new Set(copies.map(([, copy]) => copy)).size, `${part}: two states drawn alike`).toBe(states.length);
      for (const [state, copy] of copies) if (SAID[state]) expect(copy, `${part}, ${state}`).toMatch(SAID[state]);
    }
  });

  it("builds its components on the platform's own, and styles every state they can be in", () => {
    expect(drawn("dialog")).toMatch(/<dialog[^>]*data-part="dialog"/);
    expect(drawn("switch")).toContain('role="switch"');
    expect(drawn("checkbox")).toContain('type="checkbox"');
    expect(drawn("radio")).toContain('type="radio"');
    expect(drawn("slider")).toContain('type="range"');
    expect(drawn("table")).toContain("<table");
    expect(drawn("tabs")).toContain('role="tablist"');
    const statuses = PARTS.flatMap((part) => [...drawn(part).matchAll(/data-status="([a-z]+)"/g)].map(([, status]) => status));
    expect(new Set(statuses).size).toBeGreaterThanOrEqual(2);
    expect(markup, "a name of the application").toMatch(/data-brand=/);
    for (const state of [":hover", ":focus-visible", ":active", ":disabled", "[aria-invalid", ":checked", "[aria-selected", "[aria-current", "::backdrop", "prefers-reduced-motion"]) {
      expect(recipes, state).toContain(state);
    }
  });

  // A theme's pages stand in one document, its frame's: no id may be given by two of them.
  it("shows its guide, its parts in order, beside its pages, and every link leading somewhere", async () => {
    const { Page } = (await import(/* @vite-ignore */ at(`${home.code}/page.tsx`).href)) as { Page: ComponentType };
    const dashboard = existsSync(at(`${home.code}/dashboard.tsx`)) ? ((await import(/* @vite-ignore */ at(`${home.code}/dashboard.tsx`).href)) as { Dashboard: ComponentType }).Dashboard : undefined;
    const pages = [createElement(Page, { key: "page" }), createElement(Guide, { key: "guide", theme, specimens }), ...(dashboard ? [createElement(dashboard, { key: "dashboard" })] : [])];
    const whole = renderToStaticMarkup(createElement(Fragment, null, ...pages));
    const ids = [...whole.matchAll(/\sid="([\w-]+)"/g)].map(([, id]) => id);
    expect(ids.filter((id) => PARTS.some((part) => id === `guide-${part}`))).toEqual(PARTS.map((part) => `guide-${part}`));
    expect(ids).toContain("guide");
    expect(ids.filter((id, at) => ids.indexOf(id) !== at), "an id given twice").toEqual([]);
    for (const [, to] of whole.matchAll(/\shref="#([\w-]*)"/g)) expect(ids, `#${to}`).toContain(to);
  });

  it("keeps its guide out of the prompt", () => {
    expect(source("dress.css")).not.toBe("");
    const text = prompt(pattern, resolve(theme, looks(theme)[0]));
    expect(text).not.toMatch(/\.room\b|data-room|#guide|guide-|\.found\b/);
  });

  it("notes every component, and words every section of its design document", () => {
    const prose = sections(read(home.prose));
    const headings = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion", "Voice", "Components", "Do's and Don'ts", "Checks", ...(scene ? ["The scene"] : [])];
    for (const heading of headings) expect(prose[heading], heading).toBeTruthy();
    const notes = sections(prose.Components, 3);
    for (const part of PARTS) expect(notes[PART_TITLES[part]], PART_TITLES[part]).toBeTruthy();
  });

  it("takes every value a look can change from a token", () => {
    for (const [name, text] of [...code, ...dressed]) {
      // An anchor is not a colour.
      expect(withoutComments(text).replace(/href="#[\w-]+"/g, "").match(/#[0-9a-fA-F]{3,8}\b|\b0x[0-9a-fA-F]{6}\b|\b(?:rgba?|hsla?|oklab|lab|lch)\(\s*[\d.]|\boklch\(\s*[\d.]/g), name).toBeNull();
    }
    const styles = withoutComments(recipes);
    // A measure of text is in rem: ch changes when the typeface arrives, and the line rewraps.
    expect(styles.match(/[\d.]+ch\b/), "a measure in ch").toBeNull();
    for (const [, name, value] of styles.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)[;}]/g)) {
      const bare = value.replace(/var\([^()]*\)/g, "");
      if (/^font-family$/.test(name)) expect(value.trim(), name).toMatch(/^var\(/);
      if (/radius/.test(name)) expect(bare.match(/(?<![\w-])(?!50%)[\d.]+(?:px|rem|em)/), `${name}: ${value}`).toBeNull();
      if (/^(?:padding|margin|gap|row-gap|column-gap)/.test(name)) expect(bare.match(/(?<![\w.-])(?!0(?![\d.]))[\d.]+(?:px|rem|em)/), `${name}: ${value}`).toBeNull();
      if (/^(?:transition|animation)/.test(name) && name !== "animation-duration") {
        // A loop of ambient movement has a length of its own; what answers a visitor takes a token.
        if (!value.includes("infinite")) expect(bare.match(/(?<![\w-])(?!0m?s)[\d.]+m?s\b|cubic-bezier/), `${name}: ${value}`).toBeNull();
      }
    }
  });

  it("names no custom property that is not a token or its own", () => {
    const tokens = resolve(theme, { palette: theme.palettes[0].id, pair: theme.pairs[0].id });
    const sources = `${recipes}\n${motion}\n${source("page.tsx")}`;
    const local = new Set([...sources.matchAll(/(--[\w-]+)["']?\s*[:,]/g)].map(([, name]) => name));
    for (const [file, text] of code) {
      for (const [, name] of text.matchAll(/var\(\s*(--[\w-]+)/g)) expect(tokens[name.slice(2)] !== undefined || local.has(name), `${file}: ${name}`).toBe(true);
      for (const [, name] of text.matchAll(/tokens\[["'`]([\w-]+)["'`]\]/g)) expect(tokens[name], `${file}: ${name}`).toBeTruthy();
    }
  });

  // An agent copies the markup an outline shows: a class there without a rule leaves it to guess.
  it("has a rule for every class its outlines name", () => {
    const styled = new Set([...stylesheet.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name));
    const lines = [pattern.outlines.page, pattern.outlines.screen, ...Object.values(pattern.outlines.parts)].join("\n").split("\n");
    const named = lines.flatMap((line) => [...line.split(' "')[0].replace(/\[[^\]]*\]/g, "").matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name));
    // `page` is the root an outline starts with, and needs none.
    expect([...new Set(named)].filter((name) => name !== "page" && !styled.has(name))).toEqual([]);
  });

  // A prompt leaves out each token no file names (engine/unused.ts). A name put together in
  // code is not found there, and the user's scene then paints without its colour.
  it("writes each token's name whole, and finds in every look's prompt each one its files ask for", async () => {
    const tokens = resolve(theme, looks(theme)[0]);
    const prefixes = new Set(Object.keys(tokens).flatMap((name) => [...name.matchAll(/-/g)].map(({ index }) => name.slice(0, index + 1))));
    for (const [file, text] of code) {
      // A quoted start of a name, with the rest put to it.
      for (const [, start] of withoutComments(text).matchAll(/["'`](?:--)?([\w-]*-)(?:\$\{|["'`]\s*\+)/g)) {
        expect(prefixes.has(start), `${file}: a name built on "${start}"`).toBe(false);
      }
    }

    const asked = new Set<string>();
    const local = new Set([...`${recipes}\n${motion}`.matchAll(/(--[\w-]+)["']?\s*[:,]/g)].map(([, name]) => name.slice(2)));
    for (const [, text] of code) {
      for (const [, name] of withoutComments(text).matchAll(/(?:var\(\s*--|getPropertyValue\(\s*["'`]--|tokens\[\s*["'`])([\w-]+)/g)) asked.add(name);
    }
    if (scene) {
      const its = (await import(/* @vite-ignore */ at(`${home.code}/scene.js`).href)) as { tokenNames?: string[]; light: Parameters<typeof readByLight>[0] };
      expect(its.tokenNames, "`export const tokenNames`, what `mount` reads").toBeTruthy();
      expect(readByLight(its.light, tokens)).toEqual([...its.tokenNames!].sort());
      for (const name of its.tokenNames!) asked.add(name);
    }
    for (const look of looks(theme)) {
      const names = declared(prompt(pattern, resolve(theme, look)));
      expect([...asked].filter((name) => !local.has(name) && !names.has(name)), JSON.stringify(look)).toEqual([]);
    }
  });

  it.runIf(!isFixture(theme.slug))("holds each file its prompt names at its address, as the build writes it: commit public/files/", () => {
    for (const file of [...pattern.files, ...pattern.pictures.flatMap((one) => one.files)]) {
      const path = `public/files/${theme.slug}/${file.at}`;
      expect(existsSync(at(path)), `${path}: npm run build writes it, and it is committed`).toBe(true);
      expect(sha256(readFileSync(at(path))), path).toBe(file.sha256);
    }
  });

  // A theme with a dashboard shows it on a laptop and a phone; one without, its application screen.
  const work = existsSync(at(`${home.code}/dashboard.tsx`)) ? ["picture-dashboard.jpg", "picture-dashboard-phone.jpg"] : ["picture-screen.jpg"];

  it.runIf(!isFixture(theme.slug))("carries the pictures of every palette, at the sizes an agent compares at: npm run pictures", async () => {
    expect(pattern.pictures.map(({ palette }) => palette)).toEqual(theme.palettes.map(({ id }) => id));
    for (const { palette, files } of pattern.pictures) {
      expect(files.map(({ name }) => name)).toEqual(["picture-laptop.jpg", "picture-phone.jpg", "picture-components.jpg", ...work]);
      const sizes = await Promise.all(files.map(async ({ at: file }) => sharp(`public/files/${theme.slug}/${file}`).metadata()));
      expect(sizes.map(({ format }) => format)).toEqual(files.map(() => "jpeg"));
      // All but the sheet of components are windows: a laptop's, and for a dashboard a phone's too.
      expect(sizes.filter((_, i) => i !== 2).map(({ width, height }) => `${width}x${height}`), palette).toEqual(["1440x900", "390x844", "1440x900", ...(work.length > 1 ? ["390x844"] : [])]);
    }
  });

  // What an address once gave it always gives: no file there is changed in place (FR-25).
  it.runIf(!isFixture(theme.slug))("keeps at every address what the name there says", () => {
    const folder = `public/files/${theme.slug}`;
    for (const name of list(folder)) {
      const [, hash] = name.match(/\.([0-9a-f]{8})\.\w+$/) ?? [];
      if (hash) expect(sha256(readFileSync(at(`${folder}/${name}`))).slice(0, 8), name).toBe(hash);
    }
  });

  it("gives a scene's prompt the code that starts it: one module, whole, that loads", async () => {
    if (!scene) return;
    expect(prompt(pattern, resolve(theme, looks(theme)[0]))).toContain("`start-scene.js`");
    expect(starter).not.toMatch(/^import |\brupa\b|\bdocs\/|\bNFR-/im);
    // It is taken as it stands and called as the prose says: its doc comments would repeat both.
    expect(starter).not.toContain("/**");
    const its = (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(starter)}`)) as Record<string, unknown>;
    expect(Object.keys(its)).toEqual(expect.arrayContaining(["startScene", "readTokens", "thisDevice", "createJudge"]));
  });

  // An agent pastes the stylesheet into a project of its own, and most build it with Vite, whose
  // minifier stops at a selector a browser would only pass over.
  // What a stranger's agent builds that the invented application never showed it: found by building from the prompt.
  it.runIf(!isFixture(theme.slug))("shows what is pressed, what is wrong, and where a wide table scrolls", () => {
    if (stylesheet.includes(".sort")) expect(stylesheet, "a sort button, pressed").toMatch(/\.sort[^{}]*:active|:active[^{}]*\.sort|\.sort[^{}]*\{[^{}]*(\{[^{}]*\}[^{}]*)*&:active/);
    expect(pattern.outlines.parts.input, "a field's error").toContain(".error");
    expect(pattern.outlines.parts.table, "a table's box").toMatch(/^\.table-wrap/);
    expect(stylesheet).toMatch(/\.table-wrap[^{}]*\{[^}]*overflow-x: auto/);
    // A title of a card has its type wherever it stands.
    if (Object.values(pattern.outlines.parts).join().includes("card-title")) expect(stylesheet).toMatch(/^\.card-title \{[^}]*font/m);
    expect(pattern.notes.list, "an action in a row of a list").toContain("button");
  });

  it.runIf(!isFixture(theme.slug))("outlines an application screen of its own, with a table and a form", async () => {
    // A dashboard is that screen where a theme has one; its parts are outlined under Components.
    const dashboard = work.length > 1;
    const markup = await screenOf(theme.slug);
    for (const needed of [/class="table\b/, /class="field\b/, /class="button\b/]) expect(markup).toMatch(needed);
    expect(pattern.outlines.screen).toMatch(dashboard ? /<card>/ : /table\.table/);
    expect(prompt(pattern, resolve(theme, looks(theme)[0]))).toContain(dashboard ? "The dashboard:" : "An application screen, of a table and a form:");
  });

  it.runIf(!isFixture(theme.slug))("lets the keyboard reach a table that may scroll, under a name", async () => {
    for (const markup of [drawn("table"), await screenOf(theme.slug)]) {
      const [wrap] = /<div[^>]*class="table-wrap[^"]*"[^>]*>/.exec(markup) ?? [""];
      for (const attribute of [/role="region"/, /aria-label="[^"]+"/, /tabindex="0"/]) expect(wrap).toMatch(attribute);
    }
  });

  it("gives the task in numbered sentences, with nothing of the fitting left in it", () => {
    const [task] = prompt(pattern, resolve(theme, looks(theme)[0])).split("<!-- DESIGN.md starts -->");
    expect(task).not.toMatch(/[|{}]/);
    for (const [step] of task.matchAll(/^\d+\. .*$/gm)) expect(step).toMatch(/^\d+\. [A-Z]/);
  });

  // An agent writes what the file asks for, and the prompt says to write nothing into it.
  it("gives a script that is whole, asking for nothing to be written into it", () => {
    expect(script).toMatch(/^export function mount\(/m);
    expect(script).not.toMatch(/\[wiring\]|^\t*\/\/ Write /m);
  });

  it("gives a stylesheet Vite builds without an error or a warning, with the stand-ins its prompt declares", () => {
    const text = prompt(pattern, resolve(theme, looks(theme)[0]));
    const declaredThere = [...text.matchAll(/^```css\n([\s\S]*?)^```$/gm)].map(([, block]) => block).join("\n");
    expect(stylesheet.length).toBeGreaterThan(1000);
    expect(transform({ filename: "prompt.css", code: Buffer.from(`${declaredThere}\n${stylesheet}`), minify: true, targets: VITE_TARGETS }).warnings).toEqual([]);
  });

  it("lays a scene's still over its place, as a picture or, where none can be taken, without one", () => {
    if (!scene) return;
    expect(recipes).toMatch(/\.still img\s*\{[^}]*object-fit:\s*cover/);
    expect(recipes).toMatch(/\.still:empty\s*\{[^}]*background/);
  });

  it("gives every look the weights to load and a stand-in for each family its stacks name", () => {
    for (const look of looks(theme)) {
      const text = prompt(pattern, resolve(theme, look));
      const link = text.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/)![0];
      for (const [, family] of text.matchAll(/^\s*--[\w-]*font-[\w-]+: "([^"]+)"/gm)) expect(link, family).toContain(`family=${family.replaceAll(" ", "+")}`);
      for (const [, family] of text.matchAll(/"([^"]+) Fallback"(?=, )/g)) expect(text, family).toContain(`@font-face{font-family:"${family} Fallback";`);
    }
  });

  // A prompt carries the script, and a user's project has no use for the preview's own trade.
  it("keeps what the shown application does out of the script a prompt carries", () => {
    expect(withoutComments(motion)).not.toMatch(/\b(price|total|bag|cart|basket|checkout|email|send)\b|data-(price|add|send|show|words)\b|[€£]/i);
  });

  // No text is ever covered by a scene (PRD, The theme): nothing cuts or masks the page's words
  // to make an object seem to stand before them.
  it("lets no scene and no script cut or mask the words", () => {
    for (const [name, text] of [["motion.js", motion], ["scene.js", scene]] as const) {
      expect(withoutComments(text).match(/clipPath|clip-path|maskImage|mask-image/), name).toBeNull();
    }
    expect(markup).not.toContain("data-behind");
  });

  it("gives one script that holds how the page is changed, and imports nothing", async () => {
    expect(script).toMatch(/^export function move\(/m);
    expect(script).not.toMatch(/^import /m);
    // Whole, and no name of its own taken twice.
    const its = (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(script)}`)) as Record<string, unknown>;
    expect(Object.keys(its)).toContain("move");
  });

  it("gives scripts that call nothing they only tell their reader to write", () => {
    // Pasted as they are, they must run: what stands in words is added to them, never needed by them.
    const found = [script, sceneFile, starter].flatMap((code) =>
      new Linter().verify(code, { languageOptions: { sourceType: "module", ecmaVersion: "latest", globals: globals.browser }, rules: { "no-undef": "error" } }),
    );
    expect(found.map(({ line, message }) => `${line}: ${message}`)).toEqual([]);
  });

  it("holds still under reduced motion every pseudo-element it moves, by a rule no browser drops", () => {
    // `*` reaches no pseudo-element but the two it is written with.
    const pseudo = (selector: string) => selector.match(/::[\w-]+(\([\w-]+\))?/g) ?? [];
    const rules = rulesOf(recipes);
    for (const kind of ["transition", "animation"]) {
      const still = new RegExp(`\\b${kind}(-duration)?:\\s*(none|0s|0\\.01ms)`);
      const moves = new RegExp(`\\b${kind}(-[\\w-]+)?:(?!\\s*none)`);
      const where = (reduced: boolean, holds: RegExp) => new Set(rules.filter((rule) => rule.reduced === reduced && holds.test(rule.own)).flatMap((rule) => rule.selectors.flatMap(pseudo)));
      const stilled = where(true, still);
      expect([...where(false, moves)].filter((one) => !stilled.has(one)), kind).toEqual([]);
    }
    // A browser that does not know one selector of a list drops the list.
    for (const { selectors } of rules.filter((rule) => rule.reduced && rule.selectors.length > 1)) {
      expect(selectors.flatMap(pseudo).filter((one) => !/^::(before|after|backdrop)$/.test(one)), selectors.join(", ")).toEqual([]);
    }
  });

  it("gives the brand, which a project makes a link of its bar, its pointed and current looks", () => {
    const brands = rulesOf(recipes).flatMap((rule) => rule.selectors).filter((selector) => /\.brand\b/.test(selector));
    expect(brands.some((selector) => /\.brand(\b[^ ]*)?:hover|\.brand:is\([^)]*:hover/.test(selector)), "pointed at").toBe(true);
    expect(brands.some((selector) => /\.brand\b[^ ]*\[aria-current/.test(selector)), "current").toBe(true);
  });

  it("uses one library at most, three, and that only for the scene", () => {
    const imports = (text: string) => [...text.matchAll(/^\s*(?:import|export)\b[^"'\n]*?from\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']/gm)].map((match) => match[1] ?? match[2]);
    // The one thing a theme's script may bring in is what every theme shares, which a prompt carries in it.
    for (const path of imports(motion)) expect(path).toBe("../../frame/move.js");
    for (const path of imports(scene)) expect(path, path).toMatch(THREE);
    // A scene draws with three or with its own shader, never both (docs/ARCHITECTURE.md).
    if (imports(scene).length) expect(scene).not.toMatch(/getContext\(\s*["']webgl/);
    for (const path of imports(source("page.tsx"))) expect(path, "page.tsx").toMatch(/^(?:react|\.\/[\w./-]+)$/);
  });

  it("asks no other party for anything, and never names the gallery", () => {
    for (const [name, text] of [...code, ...dressed, ["page.tsx", source("page.tsx")] as const]) {
      const clean = withoutComments(text).replaceAll("http://www.w3.org/2000/svg", "");
      expect(clean.match(/https?:\/\/|XMLHttpRequest|sendBeacon|WebSocket|EventSource|@import|url\(\s*["']?\/\//), name).toBeNull();
      expect(text, name).not.toMatch(/\brupa\b/i);
    }
    expect(read(home.prose)).not.toMatch(/\brupa\b/i);
  });

  it("is given its time, and reads no clock and sets no timer of its own", () => {
    for (const [name, text] of [["motion.js", motion], ["scene.js", scene]] as const) {
      // One clock is allowed: the one that cuts a scene's building into slices, which nothing drawn reads.
      expect(withoutComments(text.replace(/^const clock=\(\) => performance\.now\(\); \/\/ the building's clock.*$/m, "")).match(/\bDate\b|performance\.now|setTimeout|setInterval|getElapsedTime|THREE\.Clock/), name).toBeNull();
      if (text) expect(text, name).toContain("seek(");
      // A time token in milliseconds: a build may write 700ms as .7s, which a bare parseFloat reads as 0.7 ms.
      expect(text, name).not.toMatch(/(?:parseFloat|parseInt|Number)\(\s*(?:\w+\(\s*["'`]--duration-|[\w.]+\[\s*["'`]duration-)/);
    }
    expect(motion).toContain("prefers-reduced-motion");
    if (scene) expect(scene).toContain("prefers-reduced-motion");
  });

  it("sets its type in typefaces of Google Fonts, each one loaded", () => {
    const fonts = source("fonts.ts");
    for (const pair of theme.pairs) {
      for (const [family, token] of [[pair.heading, "font-display"], [pair.text, "font-body"]] as const) {
        expect(GOOGLE_FONTS).toContain(family);
        expect(fonts, family).toContain(`${family.replace(/ /g, "_")}({`);
        expect(pair.tokens[token]).toContain(`"${family}"`);
      }
    }
  });

  it.runIf(scene !== "")("keeps its scene within its length, its parts in order, its files named", async () => {
    // A theme with a dashboard has one scene for both its pages, and the data that drives the
    // second: what stands where (docs/ARCHITECTURE.md, A scene).
    expect(scene.trimEnd().split("\n").length).toBeLessThanOrEqual(source("dashboard.tsx") ? 560 : 500);
    const found = ["export const files", "export const tokenNames", "export function stage(", "export function light(", "export async function mount(container, tokens"].map((part) => scene.indexOf(part));
    expect(found.every((position) => position >= 0)).toBe(true);
    expect([...found].sort((a, b) => a - b)).toEqual(found);
    const block = scene.slice(found[0], scene.indexOf("};", found[0]));
    const textures = pattern.files.map((file) => file.name).filter((name) => !(name in taken));
    expect([...block.matchAll(/["']([\w-]+\.\w+)["']\s*:/g)].map(([, name]) => name).sort()).toEqual(textures.sort());
    // Every file has a stand-in in code, so that a missing one never breaks the scene.
    if (textures.length) expect(scene).toContain(".catch(");
  });

  it("lists every file with its source, licence, and SHA-256, and holds no other", () => {
    const entries = JSON.parse(existsSync(at(`${home.files}/files.json`)) ? read(`${home.files}/files.json`) : "[]") as FileEntry[];
    // What the build and the recorder write there has a hash in its name.
    expect(list(home.files).filter((name) => name !== "files.json" && !/\.[0-9a-f]{8}\.\w+$/.test(name))).toEqual(entries.map((file) => file.name).sort());
    for (const file of entries) {
      const data = readFileSync(at(`${home.files}/${file.name}`));
      expect(file.name).toMatch(/^[\w-]+\.(?:glb|webp|avif|hdr)$/);
      expect(file.size, file.name).toBe(data.length);
      expect(file.sha256, file.name).toBe(createHash("sha256").update(data).digest("hex"));
      expect(["CC0", "ours"]).toContain(file.licence);
      expect(file.source).not.toBe("");
      expect(file.use).not.toBe("");
    }
    expect(entries.reduce((sum, file) => sum + file.size, 0)).toBeLessThanOrEqual(MOST.files);
    expect(entries.filter((file) => file.phone !== false).reduce((sum, file) => sum + file.size, 0)).toBeLessThanOrEqual(MOST.phoneFiles);
  });

  it("has a preview and a still of each view, within their weight", () => {
    for (const view of ["desktop", "mobile"] as const) {
      // A preview is named <slug>-<view>.<8 hex of its content>.<kind>.
      const of = (kind: string) =>
        list(home.previews).filter((name) => {
          const [stem, hash = "", ext, ...more] = name.split(".");
          return stem === `${theme.slug}-${view}` && /^[0-9a-f]{8}$/.test(hash) && ext === kind && more.length === 0;
        });
      for (const kind of ["mp4", "avif"]) expect(of(kind), `${view} ${kind}: npm run previews -- ${theme.slug}`).toHaveLength(1);
      expect(statSync(at(`${home.previews}/${of("mp4")[0]}`)).size).toBeLessThanOrEqual(MOST[view]);
    }
  });

  // Whether the loop's end meets its start only its recording can tell: the recorder
  // refuses one whose seam shows.
  it("has a loop of 7 to 9 seconds, in which what its scene moves by itself comes round", () => {
    const { seconds, values } = theme.loop;
    expect(seconds).toBeGreaterThanOrEqual(7);
    expect(seconds).toBeLessThanOrEqual(9);
    for (const { to } of values) expect(Number.isFinite(to)).toBe(true);
    // A scene that names how long its own movement takes to come round names the loop's length.
    const round = scene?.match(/\bLOOP = ([\d.]+)/);
    if (round) expect(seconds % Number(round[1])).toBe(0);
  });

  it("makes a prompt with every section, within its size, for every look", () => {
    for (const look of looks(theme)) {
      const tokens = resolve(theme, look);
      const text = prompt(pattern, tokens);
      expect(text.length, JSON.stringify(look)).toBeLessThanOrEqual(PROMPT_MOST);
      // The design document is cut out between its two marks: each stands in the prompt once.
      for (const mark of ["<!-- DESIGN.md starts -->", "<!-- DESIGN.md ends -->"]) expect(text.split(mark), mark).toHaveLength(2);
    }
    const document = designDocument(pattern, resolve(theme, looks(theme)[0]));
    for (const heading of ["Tokens", "Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion", "Voice", "Components", ...(scene ? ["The scene"] : []), "Files", "Do's and Don'ts"]) {
      expect(document, heading).toContain(`\n## ${heading}\n`);
    }
    const text = prompt(pattern, resolve(theme, looks(theme)[0]));
    expect(text.match(/^- \[ \] /gm)!.length).toBeGreaterThanOrEqual(20);
    // Every property the files read is declared in the document or in the stylesheet itself.
    for (const [, name] of text.matchAll(/var\(\s*(--[\w-]+)/g)) expect(text, name).toContain(`${name}:`);
  });

  it("carries no name and no text of its invented application into the prompt", async () => {
    // The words of the page and of every example the guide shows, in each of its states.
    const examples = PARTS.map((part) => {
      const { states, show } = specimens.parts[part]!;
      return drawn(part) + states.map((state) => renderToStaticMarkup(show(poseOf(state), state))).join("");
    });
    const names = namesOf(markup + (await screenOf(theme.slug)) + examples.join(""));
    expect(names.brand.length).toBeGreaterThan(0);
    // Without the shared parts, which every theme's prompt has and no page wrote.
    const own = prompt({ ...pattern, shared: { task: "", files: "", outline: "", components: "", motion: "", scene: "", start: "", still: "", techniques: "", build: "", checks: [] } }, resolve(theme, looks(theme)[0]));
    const whole = prompt(pattern, resolve(theme, looks(theme)[0]));
    for (const name of names.brand) expect(whole.toLowerCase(), name).not.toContain(name.toLowerCase());
    for (const phrase of names.phrases) expect(own.toLowerCase().includes(phrase.toLowerCase()), phrase).toBe(false);
    for (const word of names.proper) expect(holds(own, word), word).toBe(false);
    // Nor do the files the prompt has downloaded.
    const files = Object.values(taken).join("\n");
    for (const name of names.brand) expect(files.toLowerCase(), name).not.toContain(name.toLowerCase());
    for (const phrase of names.phrases) expect(files.toLowerCase().includes(phrase.toLowerCase()), phrase).toBe(false);
  });
});
