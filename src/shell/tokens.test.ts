import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { contrast, oklchToHex, parseOklch } from "../../scripts/colour.mts";

const require = createRequire(import.meta.url);
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

/** DESIGN.md, Color: each token's Day and Evening value. Black and white do not change. */
const colours: Record<string, [day: string, evening?: string]> = {
  black: ["0.17 0.008 50"],
  white: ["0.93 0.012 85"],
  ground: ["0.93 0.012 85", "0.17 0.008 50"],
  ink: ["0.17 0.008 50", "0.93 0.012 85"],
  calico: ["0.89 0.022 85", "0.23 0.012 60"],
  "ink-soft": ["0.42 0.012 60", "0.74 0.015 80"],
  line: ["0.80 0.02 85", "0.33 0.012 60"],
  edge: ["0.56 0.02 75", "0.56 0.015 70"],
  loden: ["0.42 0.06 155", "0.76 0.09 155"],
  curtain: ["0.42 0.06 155", "0.30 0.045 155"],
  tape: ["0.86 0.16 95"],
  chalk: ["0.80 0.09 10"],
  pin: ["0.50 0.17 27", "0.72 0.15 27"],
};

const modes = ["Day", "Evening"] as const;
const value = (name: string, mode: (typeof modes)[number]) => {
  const [day, evening = day] = colours[name];
  return parseOklch(`oklch(${mode === "Day" ? day : evening})`);
};

/** The shell's real stylesheet, compiled by Tailwind for the given class names. */
async function build(classes: string[]) {
  const entry = new URL("../app/globals.css", import.meta.url);
  const compiler = await compile(readFileSync(entry, "utf8"), {
    base: dirname(entry.pathname),
    loadStylesheet: async (id, base) => {
      const path = id === "tailwindcss" ? require.resolve("tailwindcss/index.css") : resolve(base, id);
      return { path, base: dirname(path), content: readFileSync(path, "utf8") };
    },
  });
  return compiler.build(classes);
}

/** The declarations of one utility in the compiled stylesheet, or nothing. */
function rule(css: string, className: string) {
  const start = css.indexOf(`.${className} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("}", start) + 1);
}

describe("colour tokens", () => {
  const css = read("./tokens.css");

  it.each(Object.entries(colours))("--color-%s holds the values of DESIGN.md", (name, [day, evening]) => {
    const expected = evening ? `light-dark(oklch(${day}), oklch(${evening}))` : `oklch(${day})`;
    expect(css).toContain(`--color-${name}: ${expected};`);
  });

  it("converts the two colours of the logos to the logos' own hex", () => {
    const fill = (file: string) => read(`../assets/${file}`).match(/path [^>]*fill="(#\w+)"/)?.[1].toLowerCase();
    expect(oklchToHex(value("black", "Day"))).toBe(fill("rupa_black.svg"));
    expect(oklchToHex(value("white", "Day"))).toBe(fill("rupa_white.svg"));
  });

  it("measures contrast as DESIGN.md states it", () => {
    expect(contrast(value("pin", "Day"), value("calico", "Day"))).toBeCloseTo(4.71, 1);
    expect(contrast(value("edge", "Day"), value("calico", "Day"))).toBeCloseTo(3.35, 1);
  });

  const textPairs = [
    ["ink", "ground"], ["ink", "calico"], ["ink-soft", "ground"], ["ink-soft", "calico"],
    ["loden", "ground"], ["loden", "calico"], ["pin", "ground"], ["pin", "calico"],
    ["white", "curtain"], ["black", "tape"], ["black", "chalk"],
  ];

  it.each(modes)("every text pair reaches 4.5:1 and every control border 3:1 in %s", (mode) => {
    for (const [text, surface] of textPairs) {
      expect(contrast(value(text, mode), value(surface, mode)), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const surface of ["ground", "calico"]) {
      expect(contrast(value("edge", mode), value(surface, mode)), `edge on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("tokens in Tailwind", () => {
  it("are reached by utilities of the same names", async () => {
    const css = await build(["bg-ground", "text-ink-soft", "border-edge", "rounded-cut", "p-18", "duration-scene", "ease-shears"]);
    expect(rule(css, "bg-ground")).toContain("background-color: var(--color-ground)");
    expect(rule(css, "text-ink-soft")).toContain("color: var(--color-ink-soft)");
    expect(rule(css, "border-edge")).toContain("border-color: var(--color-edge)");
    expect(rule(css, "rounded-cut")).toContain("border-radius: var(--radius-cut)");
    expect(rule(css, "p-18")).toContain("padding: calc(var(--spacing) * 18)");
    expect(rule(css, "duration-scene")).toContain("transition-duration: var(--transition-duration-scene)");
    expect(rule(css, "ease-shears")).toContain("transition-timing-function: var(--ease-shears)");
  });

  it("leave Tailwind's own palette out", async () => {
    expect(await build(["bg-red-500"])).not.toContain(".bg-red-500");
  });

  it("carry the spacing unit, the corner, and the motion of DESIGN.md", () => {
    const css = read("./tokens.css");
    for (const declaration of [
      "--spacing: 0.25rem;",
      "--radius-cut: 2px;",
      "--transition-duration-press: 120ms;",
      "--transition-duration-small: 240ms;",
      "--transition-duration-sheet: 480ms;",
      "--transition-duration-scene: 900ms;",
      "--ease-settle: cubic-bezier(0.16, 1, 0.3, 1);",
      "--ease-gather: cubic-bezier(0.7, 0, 0.84, 0);",
      "--ease-shears: cubic-bezier(0.65, 0, 0.15, 1);",
    ]) {
      expect(css).toContain(declaration);
    }
  });
});

describe("text roles", () => {
  // DESIGN.md, Typography: typeface, size, line height, weight, width.
  const roles: [role: string, face: string, size: string, line: string, weight: number, width?: string][] = [
    ["name", "antonio", "1.75rem", "1", 600],
    ["display", "anybody", "clamp(3.25rem, 9.5vw, 8.125rem)", "0.98", 800, "100%"],
    ["title", "anybody", "clamp(2rem, 3.6vw, 3.5rem)", "0.95", 750, "85%"],
    ["heading", "anybody", "1.375rem", "1.15", 700, "95%"],
    ["body", "instrument", "1.0625rem", "1.55", 400],
    ["interface", "instrument", "0.9375rem", "1.3", 550],
    ["measure", "martian", "0.75rem", "1.4", 400, "87.5%"],
    ["prompt", "martian", "0.8125rem", "1.65", 350, "87.5%"],
  ];

  it.each(roles)("type-%s is set as DESIGN.md says", async (role, face, size, line, weight, width) => {
    const css = rule(await build([`type-${role}`]), `type-${role}`);
    expect(css).toContain(`font-family: var(--face-${face})`);
    expect(css).toContain(`font-size: ${size};`);
    expect(css).toContain(`line-height: ${line};`);
    expect(css).toContain(`font-weight: ${weight};`);
    if (width) expect(css).toContain(`font-stretch: ${width};`);
  });
});
