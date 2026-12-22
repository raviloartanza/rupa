import type { Tokens } from "./types";

/** Tokens as declarations of custom properties, one a line. */
export const declarations = (tokens: Tokens): string[] => Object.entries(tokens).map(([name, value]) => `  --${name}: ${value};`);

/** A rule that sets them. Its number of lines depends only on the number of tokens. */
export const rule = (selector: string, tokens: Tokens): string => [`${selector} {`, ...declarations(tokens), "}"].join("\n");
