// The tokens nothing in a theme reads, which its prompt leaves out. A token is read where a
// stylesheet, a script, the object, or another token's value names it. The names are the
// same for every setting, so two documents of one theme still compare line by line.
import { COLOUR_NAMES, TOKEN_NAMES, type Theme } from "./types";

export function unreadTokens(theme: Theme, files: string): string[] {
  const options = [...theme.types, ...theme.corners, ...theme.densities, ...theme.motions];
  const given = [theme.tokens, ...options.map((option) => option.tokens)];
  const read = [files, ...given.flatMap((tokens) => Object.values(tokens))].join("\n");
  const names = new Set([...TOKEN_NAMES, ...COLOUR_NAMES.map((name) => `color-${name}`), ...given.flatMap((tokens) => Object.keys(tokens))]);
  // var(--x), or the name in quotes as a script asks for it, with or without its dashes.
  const asked = new Set([...read.matchAll(/(?:var\(\s*--|["'`](?:--)?)([\w-]+)/g)].map(([, name]) => name));
  return [...names].filter((name) => name !== "scheme" && !asked.has(name));
}
