// A look to and from an address, a message, and storage (docs/ARCHITECTURE.md, API
// Contracts). Nothing here throws, and nothing that was not recognised goes on
// (docs/SECURITY.md, Input Validation).
import { hexToOklch, oklchToHex, type Oklch } from "./colour";
import type { Look, Theme } from "./types";

export const defaultLook = (theme: Theme): Look => ({ palette: theme.palettes[0].id, pair: theme.pairs[0].id });

/** An own colour as its six digits. */
export const toHex = (colour: Oklch): string => oklchToHex(colour).slice(1);

/** Six hexadecimal digits and nothing else, as numbers; else nothing. */
export const fromHex = (text: string | null | undefined): Oklch | undefined =>
  typeof text === "string" && /^[0-9a-fA-F]{6}$/.test(text) ? hexToOklch(text.toLowerCase()) : undefined;

/** `?own=<6 hex digits>` or `?palette=<id>`, and `&pair=<id>`. A value that fails becomes the default's. */
export function parseLook(theme: Theme, params: URLSearchParams): Look {
  const look = defaultLook(theme);
  const own = fromHex(params.get("own"));
  const palette = theme.palettes.find(({ id }) => id === params.get("palette"));
  const pair = theme.pairs.find(({ id }) => id === params.get("pair"));
  if (own) look.palette = { own };
  else if (palette) look.palette = palette.id;
  if (pair) look.pair = pair.id;
  return look;
}

/** Only what differs from the default look. */
export function lookToParams(theme: Theme, look: Look): URLSearchParams {
  const params = new URLSearchParams();
  if (typeof look.palette !== "string") params.set("own", toHex(look.palette.own));
  else if (look.palette !== theme.palettes[0].id) params.set("palette", look.palette);
  if (look.pair !== theme.pairs[0].id) params.set("pair", look.pair);
  return params;
}

/** What a message holds, checked by the same parser as an address. */
export function checkLook(theme: Theme, value: unknown): Look {
  const params = new URLSearchParams();
  const read = (from: unknown, name: string): unknown =>
    typeof from === "object" && from !== null && Object.hasOwn(from, name) ? (from as Record<string, unknown>)[name] : undefined;
  const palette = read(value, "palette");
  const own = read(palette, "own");
  if (typeof palette === "string") params.set("palette", palette);
  else if (Array.isArray(own) && own.length === 3 && own.every(Number.isFinite)) params.set("own", toHex(own as unknown as Oklch));
  const pair = read(value, "pair");
  if (typeof pair === "string") params.set("pair", pair);
  return parseLook(theme, params);
}
