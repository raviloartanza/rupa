// The only way a token value is made.
import { formatOklch } from "./colour";
import { coloursOf } from "./palette";
import type { Look, Pair, Theme, Tokens } from "./types";

/** The pair of that id, else the default one. */
export const pairById = (theme: Theme, id: string): Pair => theme.pairs.find((pair) => pair.id === id) ?? theme.pairs[0];

export function resolve(theme: Theme, look: Look): Tokens {
  const { tone, colours, own } = coloursOf(theme, look.palette);
  return {
    scheme: tone,
    ...Object.fromEntries(Object.entries(colours).map(([name, colour]) => [`color-${name}`, formatOklch(colour)])),
    ...theme.tokens,
    ...own,
    // A pair comes last: it may set a size the theme gives, to fit its typefaces.
    ...pairById(theme, look.pair).tokens,
  };
}
