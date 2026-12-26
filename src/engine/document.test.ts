import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { designDocument, packed } from "./document";
import { prompt } from "./prompt";
import { resolve } from "./resolve";
import { PARTS, type Pattern } from "./types";

const HEADINGS = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion", "Voice", "Components", "The scene", "Do's and Don'ts"];

/** A pattern written by hand, small enough to see what of it reaches a document. */
const pattern: Pattern = {
  slug: "fixture",
  name: "Fixture",
  summary: "Plain and complete.",
  prose: Object.fromEntries(HEADINGS.map((heading) => [heading, `Words on ${heading}.`])),
  notes: Object.fromEntries(PARTS.map((part) => [part, `Note on ${part}.`])),
  checks: ["Is the theme's own check here?"],
  unused: ["space-2xl", "color-scrim"],
  shared: {
    task: "Design in the {name} style. {download}",
    download: "Download every file and compare its SHA-256.",
    outline: "How to read an outline.",
    components: "How to make a part that is not listed.",
    motion: "How the script runs.",
    scene: "How the scene runs.",
    start: "How the scene is started.",
    still: "How the still is photographed.",
    techniques: "What every realistic scene does.",
    build: "Build in this order.",
    checks: ["Is this a shared check?"],
  },
  outlines: { page: "main\n <button>", parts: Object.fromEntries(PARTS.map((part) => [part, `outline-of-${part}`])) },
  recipes: ".button { color: var(--color-ink); }",
  motion: "export function mount(root) {}",
  scene: "export async function mount(container, tokens) {}",
  start: "export function startScene() {}",
  faces: { "Instrument Sans": { weights: [400, 500, 700], standIn: '@font-face{font-family:"Instrument Sans Fallback";src:local("Arial")}' } },
  files: [{ name: "grain.webp", size: 1234, sha256: "ab".repeat(32), source: "made by us", licence: "ours", use: "the grain of the shape" }],
};
const tokens = resolve(theme, { palette: "chalk", pair: "plain" });
const at = (text: string, part: string) => {
  const index = text.indexOf(part);
  expect(index, part).toBeGreaterThanOrEqual(0);
  return index;
};

describe("the design document", () => {
  const text = designDocument(pattern, tokens);

  it("carries a realistic scene's techniques beside its code, and nothing of them where a theme has none", () => {
    const real = designDocument({ ...pattern, prose: { ...pattern.prose, Techniques: "Soft shadows, a smaller map on a phone." } }, tokens);
    expect(at(real, "What every realistic scene does.")).toBeGreaterThan(at(real, "## The scene"));
    expect(at(real, "Soft shadows, a smaller map on a phone.")).toBeGreaterThan(at(real, "What every realistic scene does."));
    expect(at(real, "export async function mount(container, tokens)")).toBeGreaterThan(at(real, "Soft shadows, a smaller map on a phone."));
    expect(text).not.toContain("### Techniques");
    expect(text).not.toContain("What every realistic scene does.");
  });

  it("gives the code that starts a scene after the scene's own, and only with a scene", () => {
    expect(at(text, pattern.start)).toBeGreaterThan(at(text, pattern.scene));
    expect(designDocument({ ...pattern, scene: "" }, tokens)).not.toContain(pattern.start);
  });

  it("says how the still is made after it says how the scene starts, and only with a scene", () => {
    expect(at(text, "How the still is photographed.")).toBeGreaterThan(at(text, pattern.start));
    expect(designDocument({ ...pattern, scene: "" }, tokens)).not.toContain("How the still is photographed.");
  });

  it("starts with front matter that states the look's values", () => {
    expect(text.startsWith("---\nversion: alpha\nname: Fixture\n")).toBe(true);
    expect(text).toContain(`primary: ${tokens["color-accent"]}`);
    expect(text).toContain(`  ground: ${tokens["color-ground"]}`);
    expect(text).toContain('display: { fontFamily: "Instrument Sans", fontSize: 5.5rem, fontWeight: 600, lineHeight: 1.02, letterSpacing: -0.025em }');
  });

  it("gives the custom properties whole, as written, without indentation", () => {
    expect(text).toContain(":root {\n--");
    expect(text).toContain("\n--text-display: clamp(2.75rem, 7vw, 5.5rem);");
    expect(text).toContain('\n--font-display: "Instrument Sans", "Instrument Sans Fallback", sans-serif;');
  });

  it("says which weights of each typeface to load, the nearest a family has, and gives its stand-in", () => {
    expect(text).toContain("The typefaces, from Google Fonts: Instrument Sans.");
    // 400 and 600 are asked for; this family of the test has no 600.
    expect(text).toContain("https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&display=swap");
    expect(text).toContain('@font-face{font-family:"Instrument Sans Fallback";src:local("Arial")}');
  });

  it("asks a family the look moves for its axes, and lets the page read its faces", () => {
    const moving = { ...pattern, faces: { "Instrument Sans": { ...pattern.faces["Instrument Sans"], axes: "wdth,wght@75..100,400..700" } } };
    const moved = designDocument(moving, tokens);
    expect(moved).toContain('href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&display=swap" crossorigin="anonymous">');
    expect(moved).toContain("Load only these weights and axes");
    expect(text).not.toContain("crossorigin");
  });

  it("leaves out what nothing in the theme reads", () => {
    expect(text).not.toContain("--space-2xl");
    expect(text).not.toMatch(/^\s+2xl:/m);
    expect(text).not.toContain("scrim");
  });

  it("has its sections in the order of the PRD", () => {
    const order = ["## Tokens", ...HEADINGS.map((heading) => `## ${heading}`)].map((heading) => at(text, `\n${heading}\n`));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("carries the theme's own files as they are, and a recipe and an outline for every part", () => {
    for (const source of [packed(pattern.recipes), pattern.motion, pattern.scene]) expect(text).toContain(source);
    expect(text).toContain("outline-of-switch");
    expect(text).toContain("Note on dialog.");
    expect(text).toContain("How to make a part that is not listed.");
  });

  it("joins each rule of a stylesheet onto one line, comments and strings as written", () => {
    const css = '/* a {\n b } */\n.a > b {\ncolor:red;\nbackground:\nurl(x),\nred;\n}\n.b::after {content:" {\\n}"}';
    expect(packed(css)).toBe('/* a {\n b } */\n.a>b{color:red;background:url(x),red}\n.b::after{content:" {\\n}"}');
  });

  it("closes up what a stylesheet reads either way, and never a sum or a lone star", () => {
    expect(packed(".a > .b ~ c {width:calc(var(--x) * 2 + 1px);grid-area:1 / 1}\n.d > * + * {}")).toBe(".a>.b~c{width:calc(var(--x)*2 + 1px);grid-area:1/1}\n.d>* + *{}");
  });

  it("lists each file with its address, size, and SHA-256", () => {
    expect(text).toContain(`| \`grain.webp\` | https://rupa.piloo.site/files/fixture/grain.webp | 1234 | \`${"ab".repeat(32)}\` | the grain of the shape |`);
  });

  it("says nothing of a scene or files where the theme has none", () => {
    const plain = designDocument({ ...pattern, scene: "", files: [] }, tokens);
    expect(plain).not.toContain("## The scene");
    expect(plain).not.toContain("## Files");
  });

  it("is the same text for the same input, and differs only where the look does", () => {
    expect(designDocument(pattern, tokens)).toBe(text);
    const night = designDocument(pattern, resolve(theme, { palette: "night", pair: "plain" }));
    const before = text.split("\n");
    const after = night.split("\n");
    expect(after).toHaveLength(before.length);
    const changed = after.filter((line, i) => line !== before[i]);
    for (const line of changed) expect(line).toMatch(/oklch\(|--scheme|--fixture-glow/);
  });
});

describe("the prompt", () => {
  const text = prompt(pattern, tokens);

  it("is the task, then the design document between two marks, then how to build and check it", () => {
    const order = ["# Task", "Design in the Fixture style.", "<!-- DESIGN.md starts -->", "<!-- DESIGN.md ends -->", "# Build order and checklist", "Build in this order.", "- [ ] Is this a shared check?", "- [ ] Is the theme's own check here?"].map((part) => at(text, part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(text).toContain(designDocument(pattern, tokens, { once: true }).trimEnd());
  });

  it("states each value once: its front matter names the look, and Tokens holds the values", () => {
    expect(text).toContain("<!-- DESIGN.md starts -->\n---\nversion: alpha\nname: Fixture\ndescription: \"Plain and complete.\"\n---\n");
    expect(text).toContain(`\n--color-accent: ${tokens["color-accent"]};`);
  });

  it("tells the agent to download the files only where there are files", () => {
    expect(text).toContain("Download every file and compare its SHA-256.");
    expect(prompt({ ...pattern, files: [] }, tokens)).not.toContain("Download every file");
  });
});
