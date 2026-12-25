import { readFileSync } from "node:fs";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import { carried } from "./build";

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
