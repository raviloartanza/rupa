// The design document, in the DESIGN.md format: the tokens as front matter, then the
// sections in the order of docs/PRD.md (The prompt), with the theme's own files inside
// them. Only values depend on the look (and a stand-in less where one family serves both
// faces), so two documents of one theme compare line by line.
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

/** Whether something in the theme reads a token. */
type Read = (name: string) => boolean;

const quoted = (value: string) => JSON.stringify(value);

/** The first family of a stack. */
const family = (stack: string) => stack.split('"')[1] ?? stack;

/** The largest a fluid size becomes, since the format reads no clamp(). */
const largest = (size: string) => (size.startsWith("clamp(") ? size.slice(size.lastIndexOf(",") + 1, -1).trim() : size);

function frontMatter(pattern: Pattern, tokens: Tokens, read: Read, once: boolean): string {
  const names = ["---", "version: alpha", `name: ${pattern.name}`, `description: ${quoted(pattern.summary)}`];
  if (once) return [...names, "---"].join("\n");
  const scale = (prefix: string, names: string[]) =>
    names.filter((name) => read(`${prefix}-${name}`)).map((name) => `  ${name}: ${largest(tokens[`${prefix}-${name}`])}`);
  return [
    ...names,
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
    "---",
  ].join("\n");
}

/** No agent needs code's indentation or blank lines, and a prompt is short of room (NFR-06). */
export const lean = (text: string) => text.replace(/^\s+/gm, "");

/** Nor, in a stylesheet, a break inside a rule or a space it reads without; comments and strings stay as written. */
export const packed = (css: string) => css.replace(/(\/\*[\s\S]*?\*\/|"[^"]*")| +(?=\{)|;?\n(?=\})|([{;,:])\n| ([>~\/]) |(?<=[)%\d]) (\*) (?=[\dv(])/g, (_, kept, mark, sign, times) => kept ?? mark ?? sign ?? times ?? "");

const code = (language: string, text: string) => `\`\`\`${language}\n${text.trimEnd()}\n\`\`\``;

const section = (title: string, ...parts: string[]) => [`## ${title}`, ...parts.filter(Boolean)].join("\n\n");

/** Which tokens give the weights each face is asked for; what names no weight draws at 400. */
const WEIGHTS: Record<string, string[]> = { "font-display": ["weight-display", "weight-heading"], "font-body": ["weight-body", "weight-strong"] };

/** The one request that loads each family at the weights the look uses, each the nearest it has. */
function fontsAddress(faces: Pattern["faces"], stacks: string[], tokens: Tokens): string {
  const asked = new Map<string, Set<number>>();
  for (const name of stacks) {
    const has = faces[family(tokens[name])]?.weights ?? [400];
    const weights = asked.get(family(tokens[name])) ?? new Set<number>();
    for (const wanted of [400, ...(WEIGHTS[name] ?? []).map((weight) => Number(tokens[weight]))]) {
      weights.add(has.reduce((best, weight) => (Math.abs(weight - wanted) < Math.abs(best - wanted) ? weight : best)));
    }
    asked.set(family(tokens[name]), weights);
  }
  const families = [...asked].map(([name, weights]) => {
    const list = [...weights].sort((a, b) => a - b).join(";");
    // A family the look moves is asked for whole along its axes; its weights lie within them.
    const wanted = faces[name]?.axes ?? (list === "400" ? "" : `wght@${list}`);
    return `family=${name.replaceAll(" ", "+")}${wanted && `:${wanted}`}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}

function customProperties(faces: Pattern["faces"], tokens: Tokens, read: Read): string {
  const stacks = Object.keys(tokens).filter((name) => name === "font-display" || name === "font-body" || name.includes("-font-"));
  const families = [...new Set(stacks.map((name) => family(tokens[name])))];
  const used = Object.fromEntries(Object.entries(tokens).filter(([name]) => read(name)));
  // What moves a face draws its letters to measure them, and may only where the stylesheet can be read.
  const moved = families.some((name) => faces[name]?.axes);
  return [
    `The typefaces, from Google Fonts: ${families.join(", ")}. Load only these weights${moved ? " and axes" : ""}, from there or from files the project serves:`,
    code("html", `<link rel="stylesheet" href="${fontsAddress(faces, stacks, tokens)}"${moved ? ' crossorigin="anonymous"' : ""}>`),
    "These stand-ins of the same measure keep each line in place until the typeface arrives.",
    code("css", families.map((name) => faces[name]?.standIn ?? "").filter(Boolean).join("\n")),
    "Declare these custom properties on `:root`, as written. Every colour, size, space, corner, shadow, and duration of the look comes from them.",
    code("css", lean(rule(":root", used))),
  ].join("\n\n");
}

const table = (slug: string, files: FileEntry[]) =>
  [
    "| File | Address | Bytes | SHA-256 | What it is for |",
    "| --- | --- | --- | --- | --- |",
    ...files.map((file) => `| \`${file.name}\` | ${SITE_URL}/files/${slug}/${file.name} | ${file.size} | \`${file.sha256}\` | ${file.use} |`),
  ].join("\n");

/** `once`: for the prompt, which has no room to state a value twice (NFR-06). */
export function designDocument(pattern: Pattern, tokens: Tokens, { once = false } = {}): string {
  const { prose, shared, outlines, notes, files } = pattern;
  const unused = new Set(pattern.unused);
  const read: Read = (name) => !unused.has(name);
  const parts = PARTS.map((part) => [`### ${PART_TITLES[part]}`, notes[part], code("", outlines.parts[part] ?? "")].join("\n\n"));

  return `${[
    frontMatter(pattern, tokens, read, once),
    `# ${pattern.name}`,
    section("Tokens", customProperties(pattern.faces, tokens, read)),
    section("Overview", prose.Overview),
    section("Colors", prose.Colors),
    section("Typography", prose.Typography),
    section("Layout", prose.Layout, shared.outline, code("", outlines.page)),
    section("Elevation & Depth", prose["Elevation & Depth"]),
    section("Shapes", prose.Shapes),
    section("Motion", prose.Motion, shared.motion, code("js", pattern.motion)),
    section("Voice", prose.Voice),
    section("Components", shared.components, ...parts, "### The stylesheet", code("css", packed(pattern.recipes))),
    ...(pattern.scene
      ? [
          section(
            "The scene",
            prose["The scene"],
            prose.Techniques ? `### Techniques\n\n${shared.techniques}\n\n${prose.Techniques}` : "",
            shared.scene,
            prose.Stage ?? "",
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
