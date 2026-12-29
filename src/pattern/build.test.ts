import { readFileSync } from "node:fs";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import { theme as toy } from "../themes/toy-world/theme";
import { carried, codeOf, filesOf, unwired } from "./build";

const BROWSER = Object.fromEntries(
  "window document performance requestAnimationFrame cancelAnimationFrame getComputedStyle setTimeout AbortController ResizeObserver MutationObserver Animation MessageChannel Event CustomEvent Image"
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

describe("the files of a theme its prompt has downloaded", () => {
  it("is its code, whole, as the sources stand, then its textures", () => {
    const code = codeOf(toy);
    expect(code.map(({ name }) => name)).toEqual(["toy-world.css", "motion.js", "scene.js", "start-scene.js", "stills.mjs"]);
    const [css, motion, scene, start] = code.map(({ text }) => text);
    // As they stand: indented, and with their comments.
    expect(css).toContain("\t");
    expect(motion.startsWith(readFileSync("src/frame/move.js", "utf8"))).toBe(true);
    expect(motion).not.toMatch(/^import /m);
    expect(scene).toBe(carried(readFileSync("src/themes/toy-world/scene.js", "utf8")));
    expect(start).not.toMatch(/^import |\/\*\*/m);
    for (const { name, text } of code) expect(text.endsWith("\n"), name).toBe(true);
  });

  it("names each at an address with a hash of what it holds", () => {
    for (const { file, data } of filesOf(toy)) {
      expect(file.size, file.name).toBe(Buffer.byteLength(data));
      expect(file.at, file.name).toContain(`.${file.sha256.slice(0, 8)}.`);
    }
  });
});
