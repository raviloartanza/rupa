// The design document, in the DESIGN.md format: the tokens as front matter, then the
// sections in the format's order, with the theme's own files inside them. Only the front
// matter, the custom properties, and the line of typefaces depend on the settings, and
// their number of lines does not, so two documents compare line by line.
import { COMPONENTS } from "./components";
import { rule } from "./css";
import { sections } from "./prose";
import { COLOUR_NAMES, type Pattern, type Tokens } from "./types";

const quoted = (value: string) => JSON.stringify(value);

/** The first family of a stack. */
const family = (stack: string) => stack.split('"')[1] ?? stack;

/** The largest a fluid size becomes, since the format reads no clamp(). */
const largest = (size: string) => (size.startsWith("clamp(") ? size.slice(size.lastIndexOf(",") + 1, -1).trim() : size);

function frontMatter(pattern: Pattern, tokens: Tokens): string {
  // A tone's own colours, under the prefix resolve() gave them.
  const tone = (prefix: string, pad: string) =>
    ["accent-text", "accent-soft", ...COLOUR_NAMES].map((name) => `${pad}${name}: ${quoted(tokens[`${prefix}color-${name}`])}`);
  const tones = tokens["alt-scheme"]
    ? ["light", "dark"].flatMap((scheme) => [`  ${scheme}:`, ...tone(tokens.scheme === scheme ? "" : "alt-", "    ")])
    : tone("", "  ");
  const level = (name: string, face: "display" | "body", weight: string, leading: string, tracking = "0em") =>
    `  ${name}: { fontFamily: ${quoted(family(tokens[`font-${face}`]))}, fontSize: ${largest(tokens[`text-${name}`])}, fontWeight: ${tokens[`weight-${weight}`]}, lineHeight: ${tokens[`leading-${leading}`]}, letterSpacing: ${tracking} }`;
  const scale = (prefix: string, names: string[]) => names.map((name) => `  ${name}: ${largest(tokens[`${prefix}-${name}`])}`);

  return [
    "---",
    "version: alpha",
    `name: ${pattern.name}`,
    `description: ${quoted(pattern.summary)}`,
    "colors:",
    `  primary: ${quoted(tokens["color-accent"])}`,
    `  on-primary: ${quoted(tokens["color-on-accent"])}`,
    ...tones,
    "typography:",
    level("display", "display", "display", "display", tokens["tracking-display"]),
    level("title", "display", "heading", "display", tokens["tracking-display"]),
    level("heading", "display", "heading", "display"),
    level("lead", "body", "body", "body"),
    level("body", "body", "body", "body"),
    level("small", "body", "body", "body"),
    "rounded:",
    ...scale("radius", ["control", "card", "large", "pill"]),
    "spacing:",
    ...scale("space", ["xs", "sm", "md", "lg", "xl", "2xl", "section"]),
    "motion:",
    ...["press", "quick", "move", "scene", "hold"].map((name) => `  ${name}: { duration: ${tokens[`duration-${name}`]} }`),
    `  ease-out: { timingFunction: ${quoted(tokens["ease-out"])} }`,
    `  spring: { timingFunction: ${quoted(tokens["ease-spring"])} }`,
    "---",
  ].join("\n");
}

const code = (language: string, text: string) => `\`\`\`${language}\n${text.trimEnd()}\n\`\`\``;

const section = (title: string, ...parts: string[]) => [`## ${title}`, ...parts.filter(Boolean)].join("\n\n");

/** The typefaces, then every custom property: the chosen tone, and the other one beside it. */
function customProperties(tokens: Tokens): string {
  const entries = Object.entries(tokens);
  const chosen = Object.fromEntries(entries.filter(([name]) => !name.startsWith("alt-")));
  const other = Object.fromEntries(entries.filter(([name]) => name.startsWith("alt-")).map(([name, value]) => [name.slice(4), value]));
  const faces = [...new Set([family(tokens["font-display"]), family(tokens["font-body"])])];
  const css = [rule(":root", chosen), ...(other.scheme ? [rule(`:root[data-scheme="${other.scheme}"]`, other)] : [])];
  return `The typefaces, from Google Fonts: ${faces.join(", ")}.\n\n${code("css", css.join("\n"))}`;
}

function layout(pattern: Pattern): string {
  const prose = pattern.prose.Layout;
  const views = sections(prose, 3);
  const view = (title: string, outline: string) => [`### ${title}`, views[title], code("", outline)].join("\n\n");
  return section(
    "Layout",
    prose.split("### ")[0].trim(),
    view("The landing page", pattern.skeletons.landing),
    view("The application screen", pattern.skeletons.app),
  );
}

function components(pattern: Pattern): string {
  const outlined = new Map<string, string>(); // outline to the first part that has it
  const parts = COMPONENTS.map(([name]) => {
    const outline = pattern.skeletons.parts[name];
    const first = outlined.get(outline);
    if (!first) outlined.set(outline, name);
    return [`### ${name}`, pattern.notes[name], first ? `Marked up as the ${first} above.` : code("", outline)].join("\n\n");
  });
  return section("Components", pattern.shared.components, ...parts, "### The stylesheet", code("css", pattern.recipes));
}

export function designDocument(pattern: Pattern, tokens: Tokens): string {
  const { prose, shared } = pattern;
  return `${[
    frontMatter(pattern, tokens),
    `# ${pattern.name}`,
    section("Tokens", customProperties(tokens)),
    section("Overview", prose.Overview),
    section("Colors", prose.Colors),
    section("Typography", prose.Typography),
    layout(pattern),
    section("Elevation & Depth", prose["Elevation & Depth"]),
    section("Shapes", prose.Shapes),
    section("Motion & Micro-interaction", prose.Motion, code("js", pattern.motion)),
    section("Voice & Content Strategy", prose.Voice),
    components(pattern),
    section("The object", prose["The object"], shared.object, code("js", pattern.object)),
    section("Do's and Don'ts", prose["Do's and Don'ts"]),
  ].join("\n\n")}\n`;
}

/** Which lines of a document differ from the default cut's, counted from 0. */
export function changedLines(text: string, standard: string): number[] {
  const before = standard.split("\n");
  return text.split("\n").flatMap((line, at) => (line === before[at] ? [] : [at]));
}
