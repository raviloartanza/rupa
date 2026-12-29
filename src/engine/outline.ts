// The outline of a rendered page: its elements and the hooks styles and scripts use,
// without its words. The prompt carries it, so an agent builds the same composition
// with the user's own content, and no word of the theme's invented application.
import { PARTS, type Part } from "./types";

type Element = { tag: string; attributes: [name: string, value: string][]; children: (Element | string)[] };

const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** The attributes styles and scripts hold on to; data-* and the custom properties of a style are kept too. */
const KEPT = new Set(["type", "role", "hidden", "open", "disabled", "checked", "aria-current", "aria-selected", "aria-sort", "aria-pressed", "aria-invalid"]);

/** Reads static markup as React writes it: every tag closed, every value quoted. */
function parse(html: string): (Element | string)[] {
  const root: Element = { tag: "", attributes: [], children: [] };
  const open = [root];
  // A style element's words are rules, not a part of the page.
  const token = /<(\/)?([a-zA-Z][\w-]*)((?:\s+[^\s"'=/>]+(?:="[^"]*")?)*)\s*(\/)?>|([^<]+)/g;
  for (const [, closing, tag, attributes, selfClosing, text] of html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>/g, "").matchAll(token)) {
    if (text !== undefined) open[open.length - 1].children.push(text);
    else if (closing) open.pop();
    else {
      const element: Element = {
        tag,
        attributes: [...attributes.matchAll(/([^\s"'=/>]+)(?:="([^"]*)")?/g)].map(([, name, value = ""]) => [name, value]),
        children: [],
      };
      open[open.length - 1].children.push(element);
      if (!selfClosing && !VOID.has(tag)) open.push(element);
    }
  }
  return root.children;
}

const attribute = (element: Element, name: string) => element.attributes.find(([key]) => key === name)?.[1];

/**
 * Which hooks a theme's files read, so the outline carries no other. Without the files,
 * every hook is read.
 */
function reader(files?: string) {
  const mentions = (pattern: string) => files === undefined || new RegExp(pattern).test(files);
  const camel = (name: string) => name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
  return {
    property: (name: string) => mentions(`(?:var\\(\\s*|["'])${name}(?![\\w-])`),
    // A component's heading says its part; the hook is one only where the files find an element by it.
    part: (value: string) => mentions(`data-part=.?${value}(?![\\w-])`),
    // data-scene says where the scene goes: every build has to know.
    data: (name: string) => name === "data-scene" || mentions(`${name}(?![\\w-])|dataset\\.${camel(name.slice(5))}(?!\\w)`),
    // A value is a hook only where a selector names one; else it is our own content.
    value: (name: string) => mentions(`\\[${name}[~|^$*]?=`),
  };
}

type Reader = ReturnType<typeof reader>;

/** The tag and the classes: a div with a class is written by its classes alone. */
function named(element: Element): string {
  const classes = attribute(element, "class")?.split(" ").filter(Boolean).map((name) => `.${name}`).join("") ?? "";
  return (element.tag === "div" && classes ? "" : element.tag) + classes;
}

/** An element as a selector, with its hooks. */
function selector(element: Element, reads: Reader): string {
  const hooks = element.attributes.map(([name, value]) => {
    if (name === "style") {
      const own = value.split(";").filter((declaration) => declaration.trim().startsWith("--") && reads.property(declaration.split(":")[0].trim()));
      return own.length ? `{${own.join(";")}}` : "";
    }
    // A link's target and a button's type go without saying.
    if (name === "class" || name === "href" || (name === "type" && value === "button")) return "";
    if (name === "data-part") return reads.part(value) ? `[${name}=${value}]` : "";
    if (name.startsWith("data-")) {
      if (!reads.data(name)) return "";
      return value === "" || value === "true" || !reads.value(name) ? `[${name}]` : `[${name}=${value}]`;
    }
    if (!KEPT.has(name)) return "";
    return value === "" ? `[${name}]` : `[${name}=${value}]`;
  });
  return named(element) + hooks.join("");
}

/** A drawing is the thing itself, not a composition to build anew: its markup is carried. */
const isDrawing = (node: Element) => node.tag === "svg" && attribute(node, "data-drawing") !== undefined;

function written(node: Element | string): string {
  if (typeof node === "string") return node.trim();
  const open = node.tag + node.attributes.map(([name, value]) => ` ${name}="${value}"`).join("");
  return node.children.length ? `<${open}>${node.children.map(written).join("")}</${node.tag}>` : `<${open}/>`;
}

/** How long the words are, without the words. */
function words(text: string): string {
  const trimmed = text.trim();
  if (!/\p{L}/u.test(trimmed)) return `"${/\d/.test(trimmed) ? "#" : trimmed}"`;
  return `"${trimmed.split(/\s+/).length}w"`;
}

/** What an element holds, without the blanks between elements. */
const inside = (element: Element) => element.children.filter((child) => typeof child !== "string" || child.trim());

/** The core component an element is, if it is one. */
const partOf = (element: Element): Part | undefined => PARTS.find((part) => part === attribute(element, "data-part"));

/** The values in which the later siblings differ from the first, by attribute. */
function differences(first: Element, others: Element[], reads: Reader): string {
  return first.attributes
    .filter(([name, value]) => name.startsWith("data-") && reads.data(name) && reads.value(name) && others.some((other) => attribute(other, name) !== value))
    .map(([name]) => `, ${name}: ${others.map((other) => attribute(other, name)).join(", ")}`)
    .join("");
}

/**
 * The page as an outline, one element a line, children indented, an only child after ">".
 * Each core component is taken out once, the first of its name, into `parts`, and its name
 * in angle brackets marks its place. With the theme's `files`, only the hooks they read
 * are written.
 */
export function outline(html: string, files?: string) {
  const parts: Partial<Record<Part, string>> = {};
  const reads = reader(files);

  /**
   * Two siblings with the same shape are one pattern said twice; their data may differ. A lifted
   * part is one shape, whatever its state, and so is a view, one of several of which shows: which
   * one is put away, and what is pressed in each, the theme's script sees to.
   */
  function shape(node: Element | string, inView = false): string {
    if (typeof node === "string") return "";
    if (isDrawing(node)) return written(node);
    const part = partOf(node);
    if (part) return `<${part}>`;
    const view = inView || attribute(node, "data-view") !== undefined;
    const hooks = node.attributes
      .filter(([name]) => !(view && (name === "data-off" || name === "inert")))
      .map(([name, value]) => (name === "class" || (!view && name.startsWith("aria-") && KEPT.has(name)) ? `${name}=${value}` : name));
    // Nothing of a still is written, so nothing of it sets two apart.
    const held = attribute(node, "data-still") !== undefined ? [] : inside(node);
    return `${node.tag}|${hooks.join("|")}(${held.map((child) => shape(child, view)).join(",")})`;
  }

  function print(node: Element | string, depth: number): string[] {
    const pad = " ".repeat(depth);
    if (typeof node === "string") return [pad + words(node)];
    const part = partOf(node);
    if (!part) return element(node, depth);
    if (parts[part] === undefined) {
      parts[part] = ""; // taken, so what is inside does not take the same name
      parts[part] = element(node, 0).join("\n");
    }
    return [`${pad}<${part}>`];
  }

  function element(node: Element, depth: number): string[] {
    const pad = " ".repeat(depth);
    if (isDrawing(node)) return [pad + written(node)];
    const start = pad + selector(node, reads);
    const [only, ...rest] = inside(node);
    // A still pictures the theme's own subject: a build draws its own.
    if (only === undefined || VOID.has(node.tag) || attribute(node, "data-still") !== undefined) return [start];
    if (rest.length === 0) {
      if (typeof only === "string") return [`${start} ${words(only)}`];
      const [first, ...more] = print(only, depth);
      return [`${start} > ${first.trimStart()}`, ...more];
    }
    return [start, ...children(inside(node), depth + 1)];
  }

  function children(nodes: (Element | string)[], depth: number): string[] {
    const lines: string[] = [];
    for (let at = 0; at < nodes.length; ) {
      const node = nodes[at];
      let next = at + 1;
      if (typeof node !== "string") {
        while (next < nodes.length && shape(nodes[next]) === shape(node)) next++;
      }
      lines.push(...print(node, depth));
      if (next - at > 1) {
        // What is repeated is named: a part by its mark, any other element by its tag and classes.
        const first = node as Element;
        const part = partOf(first);
        const what = part ? `<${part}>` : named(first);
        lines.push(`${" ".repeat(depth)}(+${next - at - 1} more ${what}${part ? "" : differences(first, nodes.slice(at + 1, next) as Element[], reads)})`);
      }
      at = next;
    }
    return lines;
  }

  return { page: children(parse(html).filter((node) => typeof node !== "string" || node.trim()), 0).join("\n"), parts };
}
