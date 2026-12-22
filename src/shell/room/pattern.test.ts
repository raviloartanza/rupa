import { describe, expect, it } from "vitest";
import { changedLines } from "../../engine/document";
import { prompt } from "../../engine/prompt";
import { resolve } from "../../engine/resolve";
import { defaultSettings } from "../../engine/settings";
import type { Pattern, Settings, Theme } from "../../engine/types";
import { buildPattern } from "../../pattern/build";
import { themes } from "../../themes";
import { alter } from "./fitting";
import { patternLines, sectionsOf } from "./pattern";

describe("the sections of a pattern", () => {
  it("are the headings outside the code blocks", () => {
    const lines = ["# Task", "", "## Tokens", "```css", "# not a heading", "## nor this", "```", "### Deeper", "## Shapes"];
    expect(sectionsOf(lines)).toEqual([
      { title: "Task", line: 0 },
      { title: "Tokens", line: 2 },
      { title: "Shapes", line: 8 },
    ]);
  });
});

/** Every option of every unlocked setting, one at a time, and all the last options at once. */
function fittings(theme: Theme): [string, Settings][] {
  const standard = defaultSettings(theme);
  const lists = { base: theme.baseTones, type: theme.types, corners: theme.corners, density: theme.densities, motion: theme.motions };
  const free = Object.entries(lists).filter(([name]) => !theme.locks[name as keyof typeof lists]);
  const each = free.flatMap(([name, options]) =>
    options.slice(1).map((option): [string, Settings] => [`${name}=${option.id}`, alter(theme, standard, { [name]: option.id })]),
  );
  const last = Object.fromEntries(Object.entries(lists).map(([name, options]) => [name, options.at(-1)!.id]));
  return [...each, ["accent", alter(theme, standard, { accent: [0.5, 0.2, 280] })], ["all", alter(theme, standard, last)]];
}

describe("the pattern of every theme", () => {
  const patterns = new Map<string, Pattern>();
  const patternOf = async (theme: Theme) => {
    if (!patterns.has(theme.slug)) patterns.set(theme.slug, await buildPattern(theme));
    return patterns.get(theme.slug)!;
  };

  it("is the prompt the script prints, line by line, after the way through JSON", async () => {
    for (const theme of themes) {
      const pattern = await patternOf(theme);
      const served = JSON.parse(JSON.stringify(pattern)) as Pattern;
      expect(patternLines(served, theme, defaultSettings(theme)).text, theme.slug).toBe(
        prompt(pattern, resolve(theme, defaultSettings(theme))),
      );
    }
  });

  it("marks nothing for the default cut", async () => {
    for (const theme of themes) {
      expect(patternLines(await patternOf(theme), theme, defaultSettings(theme)).changed.size).toBe(0);
    }
  });

  it("keeps its number of lines under every setting, so the marks stand beside what changed", async () => {
    for (const theme of themes) {
      const pattern = await patternOf(theme);
      const standard = patternLines(pattern, theme, defaultSettings(theme));
      for (const [name, settings] of fittings(theme)) {
        const fitted = patternLines(pattern, theme, settings);
        expect(fitted.lines.length, `${theme.slug} ${name}`).toBe(standard.lines.length);
        expect([...fitted.changed], `${theme.slug} ${name}`).toEqual(changedLines(fitted.text, standard.text));
        // A setting changes its own tokens, never most of the document.
        expect(fitted.changed.size, `${theme.slug} ${name}`).toBeGreaterThan(0);
        expect(fitted.changed.size, `${theme.slug} ${name}`).toBeLessThan(fitted.lines.length / 4);
      }
    }
  });
});
