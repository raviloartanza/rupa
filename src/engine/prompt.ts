// The whole prompt: the task, the design document between two marks, and how to build and
// check it (docs/PRD.md, The prompt).
import { designDocument } from "./document";
import type { Pattern, Tokens } from "./types";

/** What a theme may lack: textures or models to load, a scene, pictures. */
type Has = { files: boolean; scene: boolean; pictures: boolean };

/** A shared part's `{files| ...}`, `{scene| ...}`, and `{pictures| ...}`: said only to a theme that has the thing. */
export const fit = (text: string, has: Has) =>
  text.replace(/\{(files|scene|pictures)\|((?:[^{}]|\{[^{}]*\})*)\}/g, (_, need: keyof Has, inner: string) => (has[need] ? inner : ""));

export function prompt(pattern: Pattern, tokens: Tokens): string {
  const { task, build, checks } = pattern.shared;
  return `${[
    "# Task",
    task.replaceAll("{name}", pattern.name).replace("{wares}", pattern.prose.Task ? ` ${pattern.prose.Task}` : ""),
    `<!-- DESIGN.md starts -->\n${designDocument(pattern, tokens).trimEnd()}\n<!-- DESIGN.md ends -->`,
    "# Build order and checklist",
    build,
    [...checks, ...pattern.checks].map((check) => `- [ ] ${check}`).join("\n"),
  ].join("\n\n")}\n`;
}
