import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { parseOklch } from "./colour";
import { designDocument } from "./document";
import { prompt } from "./prompt";
import { resolve } from "./resolve";
import { PARTS, type Pattern, type PromptFile } from "./types";

const HEADINGS = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion", "Voice", "Components", "The scene", "Do's and Don'ts"];

const file = (name: string, at: string, size: number, use: string): PromptFile => ({ name, at, size, sha256: size.toString(16).padStart(64, "0"), use });
/** The pictures of one of the fixture's palettes, told apart as the build tells them. */
const picturesOf = (palette: string) => {
  const look = resolve(theme, { palette, pair: "plain" });
  return { palette, tone: look.scheme as "light" | "dark", accent: look["color-accent"], ground: look["color-ground"], files: [file("picture-laptop.jpg", `${palette}-laptop.44444444.jpg`, 100, `the first screen of ${palette}`)] };
};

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
    task: "Design in the {name} style.",
    files: "Download every file and compare its SHA-256.",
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
  outlines: { page: "main\n <button>", screen: "main\n <table>", parts: Object.fromEntries(PARTS.map((part) => [part, `outline-of-${part}`])) },
  scene: true,
  faces: { "Instrument Sans": { weights: [400, 500, 700], standIn: '@font-face{font-family:"Instrument Sans Fallback";src:local("Arial")}' } },
  files: [
    file("fixture.css", "fixture.11111111.css", 10, "the stylesheet"),
    file("motion.js", "motion.22222222.js", 20, "the script"),
    file("scene.js", "scene.33333333.js", 30, "the scene"),
    file("grain.webp", "grain.55555555.webp", 1234, "the grain of the shape"),
  ],
  pictures: ["chalk", "sand", "sage", "rose", "night"].map(picturesOf),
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
    expect(at(real, "How the scene runs.")).toBeGreaterThan(at(real, "Soft shadows, a smaller map on a phone."));
    expect(text).not.toContain("### Techniques");
    expect(text).not.toContain("What every realistic scene does.");
  });

  it("says how the scene is started after it says what the scene is, and only with a scene", () => {
    expect(at(text, "How the scene is started.")).toBeGreaterThan(at(text, "How the scene runs."));
    expect(designDocument({ ...pattern, scene: false }, tokens)).not.toContain("How the scene is started.");
  });

  it("says how the still is made after it says how the scene starts, and only with a scene", () => {
    expect(at(text, "How the still is photographed.")).toBeGreaterThan(at(text, "How the scene is started."));
    expect(designDocument({ ...pattern, scene: false }, tokens)).not.toContain("How the still is photographed.");
  });

  it("names the look in its front matter, and states each value once, under Tokens", () => {
    expect(text.startsWith("---\nversion: alpha\nname: Fixture\ndescription: \"Plain and complete.\"\n---\n")).toBe(true);
    expect(text).toContain(`\n--color-accent: ${tokens["color-accent"]};`);
    expect(text.split(tokens["color-ground"]).length).toBe(2);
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
    expect(text).not.toContain("scrim");
  });

  it("has its sections in the order of the PRD, the files before the rules", () => {
    const headings = ["Tokens", ...HEADINGS];
    headings.splice(headings.indexOf("Do's and Don'ts"), 0, "Files");
    const order = headings.map((heading) => at(text, `\n## ${heading}\n`));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("carries no code, but an outline of the first screen, of an application screen, and of every part", () => {
    expect(text).not.toContain("```js");
    expect(text).not.toContain("```css\n.button");
    expect(at(text, "main\n <table>")).toBeGreaterThan(at(text, "main\n <button>"));
    expect(at(text, "main\n <table>")).toBeLessThan(at(text, "## Elevation & Depth"));
    expect(text).toContain("outline-of-switch");
    expect(text).toContain("Note on dialog.");
    expect(text).toContain("How to make a part that is not listed.");
  });

  it("lists each file with its address under the gallery, its size, and its SHA-256", () => {
    expect(text).toContain("Download every file and compare its SHA-256.");
    expect(text).toContain(`| \`grain.webp\` | https://rupa.piloo.site/files/fixture/grain.55555555.webp | 1234 | \`${(1234).toString(16).padStart(64, "0")}\` | the grain of the shape |`);
    expect(text).toContain("| `fixture.css` | https://rupa.piloo.site/files/fixture/fixture.11111111.css |");
  });

  it("names the pictures of the palette in force, and no other's", () => {
    for (const palette of ["chalk", "sand", "sage", "rose", "night"]) {
      const named = designDocument(pattern, resolve(theme, { palette, pair: "plain" }));
      expect(named, palette).toContain(`${palette}-laptop.44444444.jpg`);
      expect(named.match(/-laptop\.44444444\.jpg/g), palette).toHaveLength(1);
    }
  });

  it("names, for a colour of the visitor's own, the pictures of the nearest palette: light or dark first, then hue", () => {
    const own = (colour: string) => designDocument(pattern, resolve(theme, { palette: { own: parseOklch(colour) }, pair: "plain" }));
    expect(own("oklch(0.55 0.19 18)")).toContain("rose-laptop.44444444.jpg");
    expect(own("oklch(0.5 0.1 52)")).toContain("sand-laptop.44444444.jpg");
    // The dark palette's hue is nearer, but the look is light.
    expect(own("oklch(0.7 0.12 255)")).toContain("chalk-laptop.44444444.jpg");
    expect(own("oklch(0.6 0 0)")).toMatch(/(?:chalk|sand|sage|rose)-laptop\.44444444\.jpg/);
  });

  it("says nothing of a scene where the theme has none", () => {
    const plain = designDocument({ ...pattern, scene: false }, tokens);
    expect(plain).not.toContain("## The scene");
    expect(plain).toContain("## Files");
  });

  it("is the same text for the same input, and differs only where the look does", () => {
    expect(designDocument(pattern, tokens)).toBe(text);
    const night = designDocument(pattern, resolve(theme, { palette: "night", pair: "plain" }));
    const before = text.split("\n");
    const after = night.split("\n");
    expect(after).toHaveLength(before.length);
    const changed = after.filter((line, i) => line !== before[i]);
    for (const line of changed) expect(line).toMatch(/oklch\(|--scheme|--fixture-glow|-laptop\.44444444\.jpg/);
  });
});

describe("the prompt", () => {
  const text = prompt(pattern, tokens);

  it("is the task, then the design document between two marks, then how to build and check it", () => {
    const order = ["# Task", "Design in the Fixture style.", "<!-- DESIGN.md starts -->", "<!-- DESIGN.md ends -->", "# Build order and checklist", "Build in this order.", "- [ ] Is this a shared check?", "- [ ] Is the theme's own check here?"].map((part) => at(text, part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(text).toContain(designDocument(pattern, tokens).trimEnd());
  });
});
