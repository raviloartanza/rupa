// What every theme in the list has to hold (docs/ARCHITECTURE.md, Testing Strategy).
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppScreen } from "../app-screen/app-screen";
import { contrast, type Oklch } from "../engine/colour";
import { COMPONENTS } from "../engine/components";
import { resolve } from "../engine/resolve";
import { defaultSettings } from "../engine/settings";
import { TOKEN_NAMES, type Theme } from "../engine/types";
import { countOf, MOODS, NO_QUERY, panelOf, TONES, USES } from "../shell/gallery/query";
import { themes } from ".";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const lists = ["baseTones", "types", "corners", "densities", "motions"] as const;

/** Google Fonts' families, all under an open licence (FR-23), as the list next/font loads from. */
const GOOGLE_FONTS = Object.keys(JSON.parse(read("node_modules/next/dist/compiled/@next/font/dist/google/font-data.json")) as object);

it("has themes to check", () => {
  expect(themes.length).toBeGreaterThan(0);
});

// A label that every theme matches would narrow nothing when pressed (PRD, FR-04).
it("has no filter label that matches every theme", () => {
  const panels = themes.map(panelOf);
  for (const [filter, values] of [["mood", MOODS], ["tone", TONES], ["use", USES]] as const) {
    for (const value of values) expect(countOf(panels, NO_QUERY, filter, value), `${filter} ${value}`).toBeLessThan(panels.length);
  }
});

describe.each(themes)("$name", (theme: Theme) => {
  const file = (name: string) => read(`src/themes/${theme.slug}/${name}`);
  const css = file("recipes.css");
  const code = ["theme.ts", "landing.tsx", "slots.tsx", "fonts.ts", "motion.js", "object.js"].map((name) => [name, file(name)] as const);
  const tokens = resolve(theme, defaultSettings(theme));

  it("names the two or three things it is best for", () => {
    expect(theme.goodFor.length).toBeGreaterThanOrEqual(2);
    expect(theme.goodFor.length).toBeLessThanOrEqual(3);
    expect(new Set(theme.goodFor).size).toBe(theme.goodFor.length);
  });

  it("is complete, with 3 or 4 options to a setting and at most two locks", () => {
    expect(theme.slug).toBe(theme.name.toLowerCase().replace(/ /g, "-"));
    for (const text of [theme.name, theme.summary, theme.mood]) expect(text).not.toBe("");
    for (const list of [theme.otherNames, theme.traits, theme.goodFor]) expect(list.length).toBeGreaterThan(0);
    for (const name of lists) {
      const ids = theme[name].map((option) => option.id);
      expect(ids.length, name).toBeGreaterThanOrEqual(3);
      expect(ids.length, name).toBeLessThanOrEqual(4);
      expect(new Set(ids).size, name).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
    }
    expect(Object.keys(theme.locks).length).toBeLessThanOrEqual(2);
    for (const reason of Object.values(theme.locks)) expect(reason).toMatch(/\.$/);
  });

  it("resolves every option to the shared names and its own", () => {
    for (const [key, list] of [["base", "baseTones"], ["type", "types"], ["corners", "corners"], ["density", "densities"], ["motion", "motions"]] as const) {
      for (const option of theme[list]) {
        const resolved = resolve(theme, { ...defaultSettings(theme), [key]: option.id });
        const names = Object.keys(resolved).filter((name) => !name.startsWith("alt-"));
        expect(names.filter((name) => !name.startsWith(`${theme.slug}-`)).sort(), option.id).toEqual([...TOKEN_NAMES].sort());
        for (const value of Object.values(resolved)) expect(value).not.toBe("");
      }
    }
  });

  it("gives its own colours of a tone to every tone, under its slug", () => {
    const names = theme.baseTones.map((tone) => Object.keys(tone.own ?? {}).join());
    expect(new Set(names).size).toBe(1);
    for (const name of Object.keys(theme.baseTones[0].own ?? {})) expect(name.startsWith(`${theme.slug}-`), name).toBe(true);
  });

  it.each(theme.baseTones)("keeps text and controls readable on $name", ({ colours }) => {
    const ratio = (a: Oklch, b: Oklch) => contrast(a, b);
    for (const surface of [colours.ground, colours.surface, colours.sunken]) {
      for (const text of [colours.ink, colours["ink-soft"], colours.danger]) expect(ratio(text, surface)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(colours.edge, surface)).toBeGreaterThanOrEqual(3);
    }
    for (const status of ["positive", "caution", "info", "danger"] as const) {
      expect(ratio(colours[status], colours[`${status}-soft`]), status).toBeGreaterThanOrEqual(4.5);
      expect(ratio(colours.ink, colours[`${status}-soft`]), status).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(colours["series-2"], colours.surface)).toBeGreaterThanOrEqual(3);
  });

  it("takes every value a setting can change from a token", () => {
    const styles = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(styles.match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklab|lab|lch)\(|\boklch\(\s*[\d.]/g)).toBeNull();
    const declarations = [...styles.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)[;}]/g)].map(([, name, value]) => [name, value.trim()]);
    for (const [name, value] of declarations) {
      const bare = value.replace(/var\([^()]*\)/g, "");
      if (/^(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z-]+)?$/.test(name)) {
        expect(bare.match(/(?<![\w-])(?:[3-9]|\d\d+|\d*\.\d+)(?:px|rem|em)/), `${name}: ${value}`).toBeNull();
      }
      if (/radius/.test(name)) expect(bare.match(/(?<![\w-])[\d.]+(?:px|rem|em)/), `${name}: ${value}`).toBeNull();
      if (/^(?:transition|animation)/.test(name)) {
        expect(bare.match(/(?<![\w-])(?!0m?s)[\d.]+m?s\b|cubic-bezier/), `${name}: ${value}`).toBeNull();
      }
    }
  });

  it("names no property that is not a token or its own", () => {
    // The shared application screen sets some of its own, the share of a figure among them.
    const sources = `${css}\n${file("motion.js")}\n${file("landing.tsx")}\n${read("src/app-screen/app-screen.tsx")}`;
    const local = new Set([...sources.matchAll(/(--[\w-]+)["']?\s*[:,]/g)].map(([, name]) => name));
    for (const source of [css, file("motion.js"), file("object.js")]) {
      for (const [, name] of source.matchAll(/var\(\s*(--[\w-]+)/g)) {
        expect(tokens[name.slice(2)] !== undefined || local.has(name), name).toBe(true);
      }
    }
  });

  it("has a recipe for every interface part", () => {
    for (const [component, className] of COMPONENTS) {
      expect(css, component).toMatch(new RegExp(`\\.${className}(?![\\w-])`));
    }
  });

  it("hides no part of the shared application screen", () => {
    // What a theme never shows would still stand in its prompt.
    const drawn = new Set([...renderToStaticMarkup(createElement(AppScreen)).matchAll(/class="([^"]*)"/g)].flatMap(([, names]) => names.split(" ")));
    const always = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
    for (const [, selector] of always.matchAll(/^([^{}\n]+)\{[^{}]*display:\s*none/gm)) {
      for (const [, name] of selector.matchAll(/^\.([\w-]+)\s*$/g)) expect(drawn.has(name), selector).toBe(false);
    }
  });

  it("reads a time written in milliseconds or in seconds", () => {
    // A bundler may write 700ms as .7s, so a bare parseFloat would make it 0.7 ms.
    for (const name of ["motion.js", "object.js"]) {
      expect(file(name), name).not.toMatch(/(?:parseFloat|parseInt|Number)\(\s*(?:\w+\(\s*["'`]--duration-|[\w.]+\[\s*["'`]duration-)/);
    }
  });

  it("has an answer for reduced motion", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(file("motion.js")).toContain("prefers-reduced-motion");
    expect(file("object.js")).toContain("prefers-reduced-motion");
  });

  it("uses no library but three, and that only for the object", () => {
    const imports = (source: string) => [...source.matchAll(/^\s*(?:import|export)\b[^"'\n]*?from\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']/gm)].map((match) => match[1] ?? match[2]);
    const allowed: Record<string, RegExp> = {
      "object.js": /^three$/,
      "motion.js": /^$/,
      "fonts.ts": /^next\/font\/google$/,
      "theme.ts": /^\.\.\/\.\.\/engine\//,
      "landing.tsx": /^(?:react|\.\/[\w.-]+)$/,
      "slots.tsx": /^(?:react|\.\/[\w.-]+)$/,
    };
    for (const [name, source] of code) for (const path of imports(source)) expect(path, `${name} imports ${path}`).toMatch(allowed[name]);
  });

  it("makes no request to another party, and never names the gallery", () => {
    for (const [name, source] of [...code, ["recipes.css", css] as const]) {
      const text = source.replaceAll("http://www.w3.org/2000/svg", "");
      expect(text.match(/https?:\/\/|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|@import|url\(\s*["']?\/\//), name).toBeNull();
      expect(text, name).not.toMatch(/\brupa\b/i);
    }
  });

  it("sets its type in typefaces of Google Fonts, each one loaded", () => {
    const fonts = file("fonts.ts");
    for (const option of theme.types) {
      expect(option.families.length).toBeGreaterThan(0);
      for (const family of option.families) {
        expect(GOOGLE_FONTS).toContain(family);
        expect(fonts, family).toContain(`${family.replace(/ /g, "_")}({`);
        expect(`${option.tokens["font-display"]} ${option.tokens["font-body"]}`).toContain(`"${family}"`);
      }
    }
  });

  it("keeps the object within its length, shape apart from finish", () => {
    const object = file("object.js");
    expect(object.trimEnd().split("\n").length).toBeLessThanOrEqual(220);
    const at = ["export function shape(THREE)", "export function finish(THREE, tokens)", "export function mount(container, tokens)"].map((part) => object.indexOf(part));
    expect(at.every((position) => position >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});
