// The whole prompt: the task, the design document between two marks, and how to build and
// check it (docs/PRD.md, The prompt).
import { designDocument } from "./document";
import type { Pattern, Tokens } from "./types";

/** A shared part's `{files| ...}` and `{scene| ...}`: said only to a theme that has the thing. */
export const fit = (text: string, has: { files: boolean; scene: boolean }) =>
  text.replace(/\{(files|scene)\|((?:[^{}]|\{[^{}]*\})*)\}/g, (_, need: "files" | "scene", inner: string) => (has[need] ? inner : ""));

export function prompt(pattern: Pattern, tokens: Tokens): string {
  const { task, download, build, checks } = pattern.shared;
  return `${[
    "# Task",
    task.replaceAll("{name}", pattern.name).replace("{wares}", pattern.prose.Task ? ` ${pattern.prose.Task}` : "").replace(" {download}", pattern.files.length ? ` ${download}` : ""),
    `<!-- DESIGN.md starts -->\n${designDocument(pattern, tokens, { once: true }).trimEnd()}\n<!-- DESIGN.md ends -->`,
    "# Build order and checklist",
    build,
    [...checks, ...pattern.checks].map((check) => `- [ ] ${check}`).join("\n"),
  ].join("\n\n")}\n`;
}
