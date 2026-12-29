// The design document, in the DESIGN.md format: a name and a description as front matter,
// then the sections in the order of docs/PRD.md (The prompt). The theme's code and pictures
// are files it names, with their addresses; only values depend on the look (and a stand-in
// less where one family serves both faces), and which pictures, so two documents of one
// theme compare line by line.
import { SITE_URL } from "../site";
import { parseOklch } from "./colour";
import { rule } from "./css";
import { PART_TITLES, PARTS, type Pattern, type Pictures, type PromptFile, type Tokens } from "./types";

/** Whether something in the theme reads a token. */
type Read = (name: string) => boolean;

const quoted = (value: string) => JSON.stringify(value);

/** The first family of a stack. */
const family = (stack: string) => stack.split('"')[1] ?? stack;

const frontMatter = (pattern: Pattern) => ["---", "version: alpha", `name: ${pattern.name}`, `description: ${quoted(pattern.summary)}`, "---"].join("\n");

/** No agent needs the indentation or blank lines of the values and outlines, and a prompt is short of room (NFR-06). */
export const lean = (text: string) => text.replace(/^\s+/gm, "");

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

const table = (slug: string, files: PromptFile[]) =>
  [
    "| Save as | Address | Bytes | SHA-256 | What it is |",
    "| --- | --- | --- | --- | --- |",
    ...files.map((file) => `| \`${file.name}\` | ${SITE_URL}/files/${slug}/${file.at} | ${file.size} | \`${file.sha256}\` | ${file.use} |`),
  ].join("\n");

/** A grey's hue says nothing. */
const GREY = 0.03;

/**
 * The pictures of the palette in force; with a colour of the visitor's own, those of the
 * nearest palette: light or dark first, then the hue of what leads, then how light the ground.
 */
function picturesFor(pictures: Pictures[], tokens: Tokens): PromptFile[] {
  const [, chroma, hue] = parseOklch(tokens["color-accent"]);
  const [ground] = parseOklch(tokens["color-ground"]);
  const far = (one: Pictures) => {
    const [, theirs, their] = parseOklch(one.accent);
    const turn = chroma < GREY || theirs < GREY ? 0 : Math.abs(((hue - their + 540) % 360) - 180);
    return [one.tone === tokens.scheme ? 0 : 1, turn, Math.abs(ground - parseOklch(one.ground)[0])];
  };
  const nearer = (one: number[], other: number[]) => one.map((value, i) => value - other[i]).find((difference) => difference !== 0) ?? 0;
  return [...pictures].sort((one, other) => nearer(far(one), far(other)))[0]?.files ?? [];
}

export function designDocument(pattern: Pattern, tokens: Tokens): string {
  const { prose, shared, outlines, notes } = pattern;
  const unused = new Set(pattern.unused);
  const read: Read = (name) => !unused.has(name);
  const parts = PARTS.map((part) => [`### ${PART_TITLES[part]}`, notes[part], code("", outlines.parts[part] ?? "")].join("\n\n"));

  return `${[
    frontMatter(pattern),
    `# ${pattern.name}`,
    section("Tokens", customProperties(pattern.faces, tokens, read)),
    section("Overview", prose.Overview),
    section("Colors", prose.Colors),
    section("Typography", prose.Typography),
    section("Layout", prose.Layout, shared.outline, code("", outlines.page), outlines.screen && `${pattern.dashboard ? "The dashboard:" : "An application screen, of a table and a form:"}\n\n${code("", outlines.screen)}`),
    section("Elevation & Depth", prose["Elevation & Depth"]),
    section("Shapes", prose.Shapes),
    section("Motion", prose.Motion, shared.motion),
    section("Voice", prose.Voice),
    section("Components", shared.components, ...parts),
    ...(pattern.scene
      ? [
          section(
            "The scene",
            prose["The scene"],
            prose.Techniques ? `### Techniques\n\n${shared.techniques}\n\n${prose.Techniques}` : "",
            shared.scene,
            prose.Stage ?? "",
            "### Starting it",
            shared.start,
            "### The still",
            shared.still,
          ),
        ]
      : []),
    section("Files", shared.files, table(pattern.slug, [...pattern.files, ...picturesFor(pattern.pictures, tokens)])),
    section("Do's and Don'ts", prose["Do's and Don'ts"]),
  ].join("\n\n")}\n`;
}
