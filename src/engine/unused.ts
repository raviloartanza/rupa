// The tokens nothing in a theme reads, which its prompt leaves out. A token is read where a
// stylesheet, a script, the scene, or another token's value names it. The names are the
// same for every look, so two documents of one theme still compare line by line.
import { TOKEN_NAMES, type Theme } from "./types";

export function unreadTokens(theme: Theme, files: string): string[] {
  const given = [theme.tokens, ...theme.pairs.map((pair) => pair.tokens), ...theme.palettes.map((palette) => palette.own ?? {})];
  const read = [files, ...given.flatMap((tokens) => Object.values(tokens))].join("\n");
  const names = new Set([...TOKEN_NAMES, ...given.flatMap((tokens) => Object.keys(tokens))]);
  // var(--x), or the name in quotes or after a dot as a script asks for it.
  const asked = new Set([...read.matchAll(/(?:var\(\s*--|["'`](?:--)?|tokens\.)([\w-]+)/g)].map(([, name]) => name));
  return [...names].filter((name) => name !== "scheme" && !asked.has(name));
}
