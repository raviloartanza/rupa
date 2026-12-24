// The design document, in the DESIGN.md format: the tokens as front matter, then the
// sections in the order of docs/PRD.md (The prompt), with the theme's own files inside
// them. Only values depend on the look, and the number of lines does not, so two documents
// of one theme compare line by line.
import { SITE_URL } from "../site";
import { rule } from "./css";
import { COLOUR_NAMES, PART_TITLES, PARTS, type FileEntry, type Pattern, type Tokens } from "./types";

const LEVELS: [name: string, face: "display" | "body", weight: string, leading: string, tracked: boolean][] = [
  ["display", "display", "display", "display", true],
  ["title", "display", "heading", "display", true],
  ["heading", "display", "heading", "display", false],
  ["lead", "body", "body", "body", false],
  ["body", "body", "body", "body", false],
  ["small", "body", "body", "body", false],
];
const RADII = ["control", "card", "large", "pill"];
const SPACES = ["xs", "sm", "md", "lg", "xl", "2xl", "section"];
const DURATIONS = ["press", "quick", "move", "scene", "hold"];
const EASES = [["ease-out", "out"], ["ease-spring", "spring"]];

/** Whether something in the theme reads a token. */
type Read = (name: string) => boolean;

const quoted = (value: string) => JSON.stringify(value);

/** The first family of a stack. */
const family = (stack: string) => stack.split('"')[1] ?? stack;

/** The largest a fluid size becomes, since the format reads no clamp(). */
const largest = (size: string) => (size.startsWith("clamp(") ? size.slice(size.lastIndexOf(",") + 1, -1).trim() : size);

/** A build may name a stand-in face of its own in a stack, which no other project has. */
const portable = (tokens: Tokens): Tokens =>
  Object.fromEntries(Object.entries(tokens).map(([name, value]) => [name, name.includes("font-") ? value.replace(/"[^"]+ Fallback",\s*/g, "") : value]));

function frontMatter(pattern: Pattern, tokens: Tokens, read: Read): string {
  const scale = (prefix: string, names: string[]) =>
    names.filter((name) => read(`${prefix}-${name}`)).map((name) => `  ${name}: ${largest(tokens[`${prefix}-${name}`])}`);
  return [
    "---",
    "version: alpha",
    `name: ${pattern.name}`,
    `description: ${quoted(pattern.summary)}`,
    "colors:",
    `  primary: ${tokens["color-accent"]}`,
    `  on-primary: ${tokens["color-on-accent"]}`,
    ...[...COLOUR_NAMES, "accent-text", "accent-soft"]
      .filter((name) => name !== "accent" && read(`color-${name}`))
      .map((name) => `  ${name}: ${tokens[`color-${name}`]}`),
    "typography:",
    ...LEVELS.map(([name, face, weight, leading, tracked]) => {
      const spacing = tracked ? `, letterSpacing: ${tokens["tracking-display"]}` : "";
      return `  ${name}: { fontFamily: ${quoted(family(tokens[`font-${face}`]))}, fontSize: ${largest(tokens[`text-${name}`])}, fontWeight: ${tokens[`weight-${weight}`]}, lineHeight: ${tokens[`leading-${leading}`]}${spacing} }`;
    }),
    "rounded:",
    ...scale("radius", RADII),
    "spacing:",
    ...scale("space", SPACES),
    "motion:",
    ...DURATIONS.filter((name) => read(`duration-${name}`)).map((name) => `  ${name}: { duration: ${tokens[`duration-${name}`]} }`),
    ...EASES.filter(([name]) => read(name)).map(([name, key]) => `  ${key}: { timingFunction: ${quoted(tokens[name])} }`),
    "---",
  ].join("\n");
}

const code = (language: string, text: string) => `\`\`\`${language}\n${text.trimEnd()}\n\`\`\``;

const section = (title: string, ...parts: string[]) => [`## ${title}`, ...parts.filter(Boolean)].join("\n\n");

function customProperties(tokens: Tokens, read: Read): string {
  const stacks = Object.keys(tokens).filter((name) => name === "font-display" || name === "font-body" || name.includes("-font-"));
  const faces = [...new Set(stacks.map((name) => family(tokens[name])))];
  const used = Object.fromEntries(Object.entries(tokens).filter(([name]) => read(name)));
  return [
    `The typefaces, from Google Fonts: ${faces.join(", ")}.`,
    "Declare these custom properties on `:root`, as written. Every colour, size, space, corner, shadow, and duration of the look comes from them.",
    code("css", rule(":root", used)),
  ].join("\n\n");
}

const table = (slug: string, files: FileEntry[]) =>
  [
    "| File | Address | Bytes | SHA-256 | What it is for |",
    "| --- | --- | --- | --- | --- |",
    ...files.map((file) => `| \`${file.name}\` | ${SITE_URL}/files/${slug}/${file.name} | ${file.size} | \`${file.sha256}\` | ${file.use} |`),
  ].join("\n");

export function designDocument(pattern: Pattern, resolved: Tokens): string {
  const { prose, shared, outlines, notes, files } = pattern;
  const tokens = portable(resolved);
  const unused = new Set(pattern.unused);
  const read: Read = (name) => !unused.has(name);
  const parts = PARTS.map((part) => [`### ${PART_TITLES[part]}`, notes[part], code("", outlines.parts[part] ?? "")].join("\n\n"));

  return `${[
    frontMatter(pattern, tokens, read),
    `# ${pattern.name}`,
    section("Tokens", customProperties(tokens, read)),
    section("Overview", prose.Overview),
    section("Colors", prose.Colors),
    section("Typography", prose.Typography),
    section("Layout", prose.Layout, shared.outline, code("", outlines.page)),
    section("Elevation & Depth", prose["Elevation & Depth"]),
    section("Shapes", prose.Shapes),
    section("Motion", prose.Motion, shared.motion, code("js", pattern.motion)),
    section("Voice", prose.Voice),
    section("Components", shared.components, ...parts, "### The stylesheet", code("css", pattern.recipes)),
    ...(pattern.scene
      ? [
          section(
            "The scene",
            prose["The scene"],
            prose.Techniques ? `### Techniques\n\n${shared.techniques}\n\n${prose.Techniques}` : "",
            shared.scene,
            code("js", pattern.scene),
            "### Starting it",
            shared.start,
            code("js", pattern.start),
            "### The still",
            shared.still,
            ...(files.length ? ["### Files", table(pattern.slug, files)] : []),
          ),
        ]
      : files.length
        ? [section("Files", table(pattern.slug, files))]
        : []),
    section("Do's and Don'ts", prose["Do's and Don'ts"]),
  ].join("\n\n")}\n`;
}
