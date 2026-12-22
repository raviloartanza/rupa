import { beforeAll, describe, expect, it } from "vitest";
import { COMPONENTS } from "../engine/components";
import { prompt } from "../engine/prompt";
import { resolve } from "../engine/resolve";
import { defaultSettings, parseSettings } from "../engine/settings";
import type { Pattern, Theme } from "../engine/types";
import { themes } from "../themes";
import { buildPattern } from "./build";
import { readFileSync } from "node:fs";

const PROSE = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion", "Voice", "The object", "Do's and Don'ts"];

const SETTINGS = [["base", "baseTones"], ["type", "types"], ["corners", "corners"], ["density", "densities"], ["motion", "motions"]] as const;

/** Accents whose derived colours are written long, short, and in between. */
const ACCENTS = ["6a4cf0", "0b7a3b", "c71f6e", "f4c20d", "777777", "000000", "ffffff"];

/** The default cut, each option of each setting in turn, and each with an accent of the visitor's own. */
const fittings = (theme: Theme) =>
  [
    defaultSettings(theme),
    ...SETTINGS.flatMap(([name, list]) => theme[list].map((option) => ({ ...defaultSettings(theme), [name]: option.id }))),
  ].flatMap((settings) => [settings, ...ACCENTS.map((hex) => ({ ...settings, accent: parseSettings(theme, new URLSearchParams({ accent: hex })).accent }))]);

for (const theme of themes) {
  describe(`${theme.name} as a pattern`, () => {
    let pattern: Pattern;
    let text: string;
    beforeAll(async () => {
      pattern = await buildPattern(theme);
      text = prompt(pattern, resolve(theme, defaultSettings(theme)));
    });

    it("has its prose for every section, and an outline and a note for every interface part", () => {
      for (const title of PROSE) expect(pattern.prose[title], title).toBeTruthy();
      for (const [name] of COMPONENTS) {
        expect(pattern.notes[name], name).toBeTruthy();
        expect(pattern.skeletons.parts[name], name).toBeTruthy();
      }
      expect(pattern.skeletons.landing).toContain("[data-object]");
      expect(pattern.skeletons.app).toContain("<navigation>");
    });

    it("carries the very files the frame runs", () => {
      for (const name of ["recipes.css", "motion.js", "object.js"]) {
        const file = readFileSync(new URL(`../themes/${theme.slug}/${name}`, import.meta.url), "utf8");
        expect(text, name).toContain(file.trimEnd());
      }
    });

    it("stays within 75,000 characters in every fitting", () => {
      for (const settings of fittings(theme)) expect(prompt(pattern, resolve(theme, settings)).length, JSON.stringify(settings)).toBeLessThanOrEqual(75_000);
    });

    it("says how to swap the object's shape, in this object's own terms", () => {
      // What finish() needs of a new shape differs from one object to the next.
      expect(pattern.prose["The object"]).toMatch(/"Replace the body of shape\(\) with \(your shape\): .+ Keep finish\(\) and mount\(\)\."/);
      expect(text.match(/Replace the body of shape\(\)/g)).toHaveLength(1);
    });

    it("names no font family that only our build makes", () => {
      expect(text).not.toMatch(/ Fallback"/);
    });

    it("states no custom property that nothing reads", () => {
      const read = `${pattern.recipes}\n${pattern.motion}\n${pattern.object}\n${text}`;
      const stated = [...text.matchAll(/^ {2}--([\w-]+):/gm)].map(([, name]) => name).filter((name) => name !== "scheme");
      for (const name of stated) expect(read, name).toMatch(new RegExp(`var\\(\\s*--${name}(?![\\w-])|["'](?:--)?${name}["']`));
      for (const colour of [...text.matchAll(/^ {2,4}([a-z][\w-]*-soft|scrim|series-2): /gm)].map(([, name]) => name)) {
        expect(read, colour).toMatch(new RegExp(`var\\(\\s*--color-${colour}(?![\\w-])`));
      }
    });

    it("keeps our invented content out of its hooks", () => {
      const outlines = [pattern.skeletons.landing, pattern.skeletons.app, ...Object.values(pattern.skeletons.parts)].join("\n");
      const classes = [...outlines.matchAll(/(?<![\w-])\.([a-z][\w-]*)/g)].map(([, name]) => name);
      const values = [...outlines.matchAll(/\[data-[\w-]+=([^\]]+)\]|, data-[\w-]+: ([^)]+)\)/g)].map(([, one, more]) => one ?? more);
      for (const hook of [...classes, ...values]) {
        expect(hook).not.toMatch(/roast|chore|spend|save|give|pay|pack|ship|bag|revenue|ontime|order|return|wholesale/i);
      }
      expect(outlines).not.toMatch(/data-[\w-]+=(?:Order|Customer|Bags|Total)/);
    });

    it("asks at least twenty checks", () => {
      expect(text.match(/^- \[ \] .+\?$/gm)!.length).toBeGreaterThanOrEqual(20);
    });

    it("says nothing of where it comes from, nor of the invented brands", () => {
      expect(text).not.toMatch(/\brupa\b|\bbillow\b|\btidewater\b/i);
    });

    it("names its values by token in the prose", () => {
      const written = [...Object.values(pattern.prose), ...Object.values(pattern.notes), ...pattern.checks].join("\n");
      expect(written.match(/#[0-9a-f]{6}\b|oklch\(|rgba?\(|\b\d+m?s\b/i)).toBeNull();
    });
  });
}
