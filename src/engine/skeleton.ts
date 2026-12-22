// The skeleton of a rendered view: its elements and the hooks styles and scripts use,
// without its words. The prompt carries it, so an agent builds the same composition
// with the user's own content.

type Element = { tag: string; attributes: [name: string, value: string][]; children: (Element | string)[] };

const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** The attributes styles and scripts hold on to; data-* and the custom properties of a style are kept too. */
const KEPT = new Set(["class", "type", "role", "hidden", "href", "aria-current", "aria-selected", "aria-sort"]);

/** Reads static markup as React writes it: every tag closed, every value quoted. */
function parse(html: string): (Element | string)[] {
  const root: Element = { tag: "", attributes: [], children: [] };
  const open = [root];
  const token = /<(\/)?([a-zA-Z][\w-]*)((?:\s+[^\s"'=/>]+(?:="[^"]*")?)*)\s*(\/)?>|([^<]+)/g;
  for (const [, closing, tag, attributes, selfClosing, text] of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(token)) {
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

function opening(element: Element): string {
  const attributes = element.attributes.flatMap(([name, value]) => {
    if (name === "style") {
      const own = value.split(";").filter((declaration) => declaration.trim().startsWith("--"));
      return own.length ? [` style="${own.join(";")}"`] : [];
    }
    if (!KEPT.has(name) && !name.startsWith("data-")) return [];
    if (name === "href") return [' href="#"'];
    return [value === "" ? ` ${name}` : ` ${name}="${value}"`];
  });
  return `<${element.tag}${attributes.join("")}>`;
}

/** How long the words are, without the words. */
function words(text: string): string {
  const trimmed = text.trim();
  if (!/\p{L}/u.test(trimmed)) return /\d/.test(trimmed) ? "[number]" : trimmed;
  const count = trimmed.split(/\s+/).length;
  return `[${count} ${count === 1 ? "word" : "words"}]`;
}

/** Two siblings with the same signature are one pattern said twice. */
const signature = (element: Element) =>
  [element.tag, ...element.attributes.filter(([name]) => name === "class" || name === "hidden" || name.startsWith("aria-") && KEPT.has(name) || name.startsWith("data-")).map(([name, value]) => `${name}=${value}`)].join("|");

/**
 * The view as indented markup. Each part named in `lift` (name to class) is taken out
 * once into `parts`, and a comment marks its place.
 */
export function skeleton(html: string, lift: Record<string, string> = {}) {
  const parts: Record<string, string> = {};

  function print(node: Element | string, depth: number, lifting: boolean): string[] {
    const pad = " ".repeat(depth);
    if (typeof node === "string") return node.trim() ? [pad + words(node)] : [];

    if (lifting) {
      const classes = attribute(node, "class")?.split(" ") ?? [];
      const names = Object.keys(lift).filter((name) => classes.includes(lift[name]));
      const name = names.find((candidate) => !parts[candidate]) ?? names[0];
      if (name) {
        if (!parts[name]) {
          parts[name] = ""; // taken, so what is inside does not take the same name
          parts[name] = element(node, 0).join("\n");
        }
        return [`${pad}<!-- ${name} -->`];
      }
    }
    return element(node, depth);
  }

  function element(node: Element, depth: number): string[] {
    const pad = " ".repeat(depth);
    const start = pad + opening(node);
    if (VOID.has(node.tag)) return [start];
    const end = `</${node.tag}>`;
    const [only] = node.children;
    if (node.children.length === 0) return [start + end];
    if (node.children.length === 1 && typeof only === "string") return [start + words(only) + end];
    return [start, ...children(node.children, depth + 1), pad + end];
  }

  function children(nodes: (Element | string)[], depth: number): string[] {
    const lines: string[] = [];
    for (let at = 0; at < nodes.length; ) {
      const node = nodes[at];
      let next = at + 1;
      if (typeof node !== "string") {
        while (next < nodes.length && typeof nodes[next] !== "string" && signature(nodes[next] as Element) === signature(node)) next++;
      }
      lines.push(...print(node, depth, true));
      if (next - at > 1) lines.push(`${" ".repeat(depth)}<!-- ${next - at - 1} more like it -->`);
      at = next;
    }
    return lines;
  }

  return { frame: children(parse(html), 0).join("\n"), parts };
}
