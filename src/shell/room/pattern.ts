// The pattern of the fitting (PRD, FR-18 to FR-20): the prompt as lines, the ones the
// visitor's settings changed, and its sections. The text is only ever prompt()'s own
// (docs/SECURITY.md, Trust Boundaries).
import { changedLines } from "../../engine/document";
import { prompt } from "../../engine/prompt";
import { resolve } from "../../engine/resolve";
import { defaultSettings } from "../../engine/settings";
import type { Pattern, Settings, Theme } from "../../engine/types";

export type Lines = {
  /** The whole prompt, as it is copied. */
  text: string;
  lines: string[];
  /** The lines that differ from the default cut's, counted from 0. */
  changed: ReadonlySet<number>;
};

/** The default cut's prompt, made once a theme: every change of setting is held against it. */
const standards = new WeakMap<Pattern, string>();

export function patternLines(pattern: Pattern, theme: Theme, settings: Settings): Lines {
  let standard = standards.get(pattern);
  if (standard === undefined) standards.set(pattern, (standard = prompt(pattern, resolve(theme, defaultSettings(theme)))));
  const text = prompt(pattern, resolve(theme, settings));
  return { text, lines: text.split("\n"), changed: new Set(changedLines(text, standard)) };
}

export type Section = { title: string; line: number };

/** The headings of the first two levels, leaving out what stands in a code block. */
export function sectionsOf(lines: readonly string[]): Section[] {
  const found: Section[] = [];
  let code = false;
  lines.forEach((text, line) => {
    if (text.startsWith("```")) code = !code;
    const heading = code ? null : /^#{1,2} (.+)$/.exec(text);
    if (heading) found.push({ title: heading[1], line });
  });
  return found;
}

const patterns = new Map<string, Promise<Pattern>>();

/** What the build gathered of a theme. Fetched once; a failed fetch is tried again. */
export function fetchPattern(slug: string): Promise<Pattern> {
  let found = patterns.get(slug);
  if (!found) {
    found = fetch(`/patterns/${slug}.json`).then((response) => {
      if (!response.ok) throw new Error(`The pattern of ${slug} is not there: ${response.status}`);
      return response.json() as Promise<Pattern>;
    });
    found.catch(() => patterns.delete(slug));
    patterns.set(slug, found);
  }
  return found;
}
