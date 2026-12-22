// The design document, in the DESIGN.md format: the tokens as front matter, then the
// sections in the format's order, with the theme's own files inside them. Only the front
// matter, the custom properties, and the line of typefaces depend on the settings, and
// their number of lines does not, so two documents compare line by line.
import { COMPONENTS } from "./components";
import { rule } from "./css";
import { sections } from "./prose";
import { COLOUR_NAMES, type Pattern, type Tokens } from "./types";

const quoted = (value: string) => JSON.stringify(value);

const RADII = ["control", "card", "large", "pill"];
const SPACES = ["xs", "sm", "md", "lg", "xl", "2xl", "section"];
const DURATIONS = ["press", "quick", "move", "scene", "hold"];

/** The custom properties the front matter states, so the block of custom properties need not. */
const STATED = new Set([
  ...["accent", "on-accent", "accent-text", "accent-soft", ...COLOUR_NAMES].map((name) => `color-${name}`),
  ...RADII.map((name) => `radius-${name}`),
  ...SPACES.map((name) => `space-${name}`),
  ...DURATIONS.map((name) => `duration-${name}`),
  "ease-out",
  "ease-spring",
]);

/** How the front matter's names become custom properties. */
const NAMING =
  "Declare the front matter's values as custom properties too: colour `x` as `--color-x` (`primary` is `--color-accent`, `on-primary` is `--color-on-accent`), `rounded.x` as `--radius-x`, `spacing.x` as `--space-x`, durations as `--duration-x`, easings as `--ease-out` and `--ease-spring`. Each colour set goes under the selector whose `--scheme` names it. The block below wins where both set one.";

/** The first family of a stack. */
const family = (stack: string) => stack.split('"')[1] ?? stack;

/** The largest a fluid size becomes, since the format reads no clamp(). */
const largest = (size: string) => (size.startsWith("clamp(") ? size.slice(size.lastIndexOf(",") + 1, -1).trim() : size);


/** Whether something in the theme reads a token; the other tone's are read by the same names. */
type Read = (name: string) => boolean;

function frontMatter(pattern: Pattern, tokens: Tokens, read: Read): string {
  // A tone's own colours, under the prefix resolve() gave them.
  const tone = (prefix: string, pad: string) =>
    ["accent-text", "accent-soft", ...COLOUR_NAMES]
      .filter((name) => read(`color-${name}`))
      .map((name) => `${pad}${name}: ${tokens[`${prefix}color-${name}`]}`);
  const tones = tokens["alt-scheme"]
    ? ["light", "dark"].flatMap((scheme) => [`  ${scheme}:`, ...tone(tokens.scheme === scheme ? "" : "alt-", "    ")])
    : tone("", "  ");
  const level = (name: string, face: "display" | "body", weight: string, leading: string, tracking = "") =>
    `  ${name}: { fontFamily: ${quoted(family(tokens[`font-${face}`]))}, fontSize: ${largest(tokens[`text-${name}`])}, fontWeight: ${tokens[`weight-${weight}`]}, lineHeight: ${tokens[`leading-${leading}`]}${tracking ? `, letterSpacing: ${tracking}` : ""} }`;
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
    ...tones,
    "typography:",
    level("display", "display", "display", "display", tokens["tracking-display"]),
    level("title", "display", "heading", "display", tokens["tracking-display"]),
    level("heading", "display", "heading", "display"),
    level("lead", "body", "body", "body"),
    level("body", "body", "body", "body"),
    level("small", "body", "body", "body"),
    "rounded:",
    ...scale("radius", RADII),
    "spacing:",
    ...scale("space", SPACES),
    "motion:",
    ...DURATIONS.filter((name) => read(`duration-${name}`)).map((name) => `  ${name}: { duration: ${tokens[`duration-${name}`]} }`),
    ...[["ease-out", "ease-out"], ["ease-spring", "spring"]]
      .filter(([name]) => read(name))
      .map(([name, key]) => `  ${key}: { timingFunction: ${quoted(tokens[name])} }`),
    "---",
  ].join("\n");
}

const code = (language: string, text: string) => `\`\`\`${language}\n${text.trimEnd()}\n\`\`\``;

const section = (title: string, ...parts: string[]) => [`## ${title}`, ...parts.filter(Boolean)].join("\n\n");

/** The typefaces, then the custom properties the front matter cannot state: the chosen tone's, and the other one's beside it. */
function customProperties(tokens: Tokens, read: Read): string {
  // A fluid size is stated only by its largest, so it stays here whole.
  const entries = Object.entries(tokens).filter(
    ([name, value]) => read(name.replace(/^alt-/, "")) && (!STATED.has(name.replace(/^alt-/, "")) || value.startsWith("clamp(")),
  );
  const chosen = Object.fromEntries(entries.filter(([name]) => !name.startsWith("alt-")));
  const other = Object.fromEntries(entries.filter(([name]) => name.startsWith("alt-")).map(([name, value]) => [name.slice(4), value]));
  // A theme may set type in a third face, under a name of its own that says it is a font.
  const stacks = ["font-display", "font-body", ...Object.keys(chosen).filter((name) => name.includes("-font-"))];
  const faces = [...new Set(stacks.map((name) => family(tokens[name])))];
  const css = [rule(":root", chosen), ...(other.scheme ? [rule(`:root[data-scheme="${other.scheme}"]`, other)] : [])];
  const tones = other.scheme
    ? " The second block is the other tone: set `data-scheme` on the root to its `--scheme` to show it, from the visitor's choice or `prefers-color-scheme`; without the attribute the first block holds."
    : "";
  return `The typefaces, from Google Fonts: ${faces.join(", ")}.\n\n${NAMING}${tones}\n\n${code("css", css.join("\n"))}`;
}

function layout(pattern: Pattern): string {
  const prose = pattern.prose.Layout;
  const views = sections(prose, 3);
  const view = (title: string, outline: string) => [`### ${title}`, views[title], code("", outline)].join("\n\n");
  return section(
    "Layout",
    prose.split("### ")[0].trim(),
    pattern.shared.outline,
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

/** A build tool may add a fallback family of its own to a stack, which no other project has. */
const portable = (tokens: Tokens): Tokens =>
  Object.fromEntries(Object.entries(tokens).map(([name, value]) => [name, name.includes("font-") ? value.replace(/"[^"]+ Fallback",\s*/g, "") : value]));

export function designDocument(pattern: Pattern, resolved: Tokens): string {
  const { prose, shared } = pattern;
  const tokens = portable(resolved);
  const unused = new Set(pattern.unused);
  const read: Read = (name) => !unused.has(name);
  return `${[
    frontMatter(pattern, tokens, read),
    `# ${pattern.name}`,
    section("Tokens", customProperties(tokens, read)),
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
