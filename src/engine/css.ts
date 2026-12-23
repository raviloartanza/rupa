/** Tokens as declarations of custom properties, one a line. */
export const declarations = (tokens: Record<string, string>): string[] =>
  Object.entries(tokens).map(([name, value]) => `  --${name}: ${value};`);

/** A rule that sets them. Its number of lines depends only on the number of tokens. */
export const rule = (selector: string, tokens: Record<string, string>): string =>
  [`${selector} {`, ...declarations(tokens), "}"].join("\n");
