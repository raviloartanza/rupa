import { existsSync, readFileSync } from "node:fs";
import { tokenizer } from "acorn";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import { themes } from "../themes";
import { carried, dense, unwired } from "./build";

const BROWSER = Object.fromEntries(
  "window document performance requestAnimationFrame cancelAnimationFrame getComputedStyle setTimeout AbortController ResizeObserver MutationObserver Animation MessageChannel Event Image"
    .split(" ")
    .map((name) => [name, "readonly" as const]),
);

describe("what of a theme's script its prompt carries", () => {
  it("says a block of wiring in its own words, and leaves its code out", () => {
    const script = ["export function mount(root) {", "  // [wiring]", "  // A press opens it.", "  // [code]", "  const open=() => root.open();", "  // [/wiring]", "  return {};", "}", ""].join("\n");
    expect(carried(script)).toBe(["export function mount(root) {", "  // A press opens it.", "  return {};", "}", ""].join("\n"));
  });

  it("leaves a stylesheet's block of wiring to its words", () => {
    const styles = [".step { a: b; }", "/* [wiring] A further step is like the first. */", ".step + .step { c: d; }", "/* [/wiring] */", "\t/* [wiring] */", "\t.step { e: f; }", "\t/* [/wiring] */", ".say {}", ""].join("\n");
    expect(unwired(styles)).toBe([".step { a: b; }", "/* A further step is like the first. */", ".say {}", ""].join("\n"));
  });

  it("leaves out what only measures the start", () => {
    const script = ["// [measure] for a page that measures", "const lap=(n) => n, rested=(n) => n;", "// [/measure]", 'build(); lap("ground"); draw();', "await turn(); rested(now);", ""].join("\n");
    expect(carried(script)).toBe(["build(); draw();", "await turn(); ", ""].join("\n"));
  });

  it("carries a script with no such block as it stands", () => {
    const script = "const a=1; // code\n";
    expect(carried(script)).toBe(script);
  });
});

describe.each(["motion", "scene"])("the %s Toy World's prompt carries", (name) => {
  it("calls on nothing that was left out, and measures nothing", () => {
    const script = carried(readFileSync(`src/themes/toy-world/${name}.js`, "utf8"));
    const faults = new Linter().verify(script, { languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: BROWSER }, rules: { "no-undef": "error" } });
    expect(faults.map(({ line, message }) => `${line}: ${message}`)).toEqual([]);
    expect(script).not.toMatch(/\[(wiring|measure)\]|\blap\(|performance\.measure/);
  });
});

/** A script's words and comments, each with whether a new line comes before it. */
function words(script: string) {
  const found: [number, number][] = [];
  const reading = tokenizer(script, { ecmaVersion: "latest", sourceType: "module", onComment: (_block, _text, start, end) => found.push([start, end]) });
  for (const { start, end } of reading) found.push([start, end]);
  found.sort(([one], [two]) => one - two);
  return found.map(([start, end], i) => [script.slice(start, end), script.slice(found[i - 1]?.[1] ?? 0, start).includes("\n")]);
}

describe("the spaces a prompt's script is given without", () => {
  it("takes only those no word needs, and no comment, string, or line", () => {
    const script = "const a = b + +c - -d; // why: this value\nconst r = x ? .5 : / a b /.test(s) ? 1 . toFixed(2) : `  ${ a }  ` + 'a  b';\nconst y = a / /x/.lastIndex\n[0].at( 0 )";
    expect(dense(script)).toBe("const a=b+ +c- -d;// why: this value\nconst r=x?.5:/ a b /.test(s)?1 .toFixed(2):`  ${a}  `+'a  b';\nconst y=a/ /x/.lastIndex\n[0].at(0)");
  });

  it.each(themes.map((theme) => theme.slug))("leaves %s's scripts with the same words in the same lines", (slug) => {
    for (const name of ["motion", "scene"].filter((name) => existsSync(`src/themes/${slug}/${name}.js`))) {
      const script = readFileSync(`src/themes/${slug}/${name}.js`, "utf8");
      expect(words(dense(script)), name).toEqual(words(script));
    }
  });
});
