import { describe, expect, it } from "vitest";
import { changedLines, designDocument } from "./document";
import { fixture, fixturePattern, night } from "./fixture";
import { resolve } from "./resolve";
import { defaultSettings } from "./settings";
import type { Settings } from "./types";

const write = (changes: Partial<Settings> = {}) => designDocument(fixturePattern, resolve(fixture, { ...defaultSettings(fixture), ...changes }));
const standard = write();

describe("the design document", () => {
  it("opens with front matter, then its sections in the order of the format", () => {
    expect(standard.startsWith("---\nversion: alpha\nname: Fixture\ndescription: \"A theme for tests.\"\ncolors:\n")).toBe(true);
    expect([...standard.matchAll(/^## (.+)$/gm)].map(([, title]) => title)).toEqual([
      "Tokens", "Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes",
      "Motion & Micro-interaction", "Voice & Content Strategy", "Components", "The object", "Do's and Don'ts",
    ]);
  });

  it("gives both tones, in the front matter and as custom properties", () => {
    const front = standard.split("---\n")[1];
    expect(front).toMatch(/\n  primary: oklch\(/);
    expect(front).toMatch(/\n  light:\n(    .+\n)+  dark:\n/);
    expect(standard).toContain(":root {\n  --");
    expect(standard).toContain("\n  --fixture-own: kept;");
    expect(standard).toContain(':root[data-scheme="dark"] {\n  --scheme: dark;');
    expect(write({ base: night.id })).toContain(':root[data-scheme="light"] {\n  --scheme: light;');
  });

  it("states every token once, in the front matter or as a custom property", () => {
    const tokens = { ...resolve(fixture, defaultSettings(fixture)), "space-section": "clamp(4rem, 9vw, 7.5rem)", "space-md": "1rem", "color-ink": "oklch(0.2 0 0)" };
    const text = designDocument(fixturePattern, tokens);
    const front = text.split("---\n")[1];
    const css = text.slice(text.indexOf("```css\n:root {"), text.indexOf("\n```", text.indexOf("```css\n:root {")));
    for (const [name, value] of Object.entries(tokens).filter(([name]) => !name.startsWith("alt-"))) {
      if (css.includes(`\n  --${name}: ${value};`)) continue;
      expect(front, name).toContain(value);
      expect(css, name).not.toContain(`--${name}:`);
    }
    expect(css).not.toContain("--color-ink:");
    expect(css).not.toContain("--space-md:");
    expect(css).toContain("--space-section: clamp(4rem, 9vw, 7.5rem);");
    expect(text).toContain("`--color-x`");
  });

  it("writes each level of type as a map a YAML reader accepts", () => {
    const levels = [...standard.split("---\n")[1].matchAll(/^ {2}(?:display|title|heading|lead|body|small): \{ (.*) \}$/gm)];
    expect(levels).toHaveLength(6);
    for (const [, inside] of levels) for (const pair of inside.split(", ")) expect(pair).toMatch(/^\w+: \S.*[^,\s]$|^\w+: [^,\s]$/);
    expect(levels[0][1]).toContain("letterSpacing: ");
    expect(levels[4][1]).not.toContain("letterSpacing");
  });

  it("takes sizes a format can read from a clamp, and names the typefaces", () => {
    const tokens = { ...resolve(fixture, defaultSettings(fixture)), "text-display": "clamp(3rem, 7vw, 6rem)", "space-section": "clamp(4rem, 9vw, 7.5rem)" };
    const text = designDocument(fixturePattern, tokens);
    expect(text).toContain('display: { fontFamily: "Inter", fontSize: 6rem,');
    expect(text).toContain("  section: 7.5rem");
    expect(text).toContain("Google Fonts: Inter.");
  });

  it("names a face the theme gives under a name of its own", () => {
    const tokens = { ...resolve(fixture, defaultSettings(fixture)), "fixture-font-readout": '"Share Tech Mono", "Share Tech Mono Fallback", monospace' };
    expect(designDocument(fixturePattern, tokens)).toContain("Google Fonts: Inter, Share Tech Mono.");
  });

  it("carries the theme's files as they are, and every part's outline and note", () => {
    for (const text of [fixturePattern.recipes, fixturePattern.motion, fixturePattern.object]) expect(standard).toContain(text.trimEnd());
    expect(standard).toContain("### empty state\n\nThe empty state is square.\n\n```\n.empty\n```");
    expect(standard).toMatch(/### The landing page\n\nOne column\.\n\n```\nmain > h1 "3w"\n```/);
    expect(standard).toMatch(/### The application screen\n\nA rail and a body\.\n\n```\n\.app\n <navigation>\n```/);
  });

  it("changes only the lines a setting changes", () => {
    expect(changedLines(standard, standard)).toEqual([]);
    for (const change of [{ base: "night" }, { type: "b" }, { density: "snug" }, { motion: "quiet" }, { accent: [0.6, 0.1, 250] as [number, number, number] }]) {
      const text = write(change);
      expect(text.split("\n").length, JSON.stringify(change)).toBe(standard.split("\n").length);
      const lines = changedLines(text, standard).map((at) => text.split("\n")[at]);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line).toMatch(/^\s*(--|[\w-]+:|:root)|Google Fonts/);
    }
  });

  it("leaves out the fallback families a build tool made, which no other project has", () => {
    const tokens = { ...resolve(fixture, defaultSettings(fixture)), "font-display": '"Inter", "Inter Fallback", sans-serif', "alt-font-body": '"Lora", "Lora Fallback", serif' };
    const text = designDocument(fixturePattern, tokens);
    expect(text).not.toContain("Fallback");
    expect(text).toContain('--font-display: "Inter", sans-serif;');
  });

  it("leaves out the tokens nothing in the theme reads", () => {
    const unused = ["color-scrim", "space-2xl", "fixture-own"];
    const text = designDocument({ ...fixturePattern, unused }, resolve(fixture, defaultSettings(fixture)));
    for (const name of ["scrim:", "2xl:", "--fixture-own"]) expect(text).not.toContain(name);
    expect(standard).toContain("--fixture-own");
    expect(text).toContain("shade:");
  });

  it("says who shows the other tone", () => {
    expect(standard).toContain("set `data-scheme` on the root");
    expect(standard).toContain("prefers-color-scheme");
  });
});
