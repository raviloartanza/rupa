// The only way a token value is made.
import { accentTokens } from "./accent";
import { formatOklch } from "./colour";
import type { BaseTone, Settings, Theme, Tokens } from "./types";

/** The option of that id, else the default cut's. */
const pick = <T extends { id: string }>(options: T[], id: string): T =>
  options.find((option) => option.id === id) ?? options[0];

export function resolve(theme: Theme, settings: Settings): Tokens {
  const base = pick(theme.baseTones, settings.base);
  const paint = (tone: BaseTone): Tokens => ({
    scheme: tone.tone,
    ...Object.fromEntries(Object.entries(tone.colours).map(([name, colour]) => [`color-${name}`, formatOklch(colour)])),
    ...Object.fromEntries(Object.entries(tone.own ?? {}).map(([name, value]) => [name, typeof value === "string" ? value : formatOklch(value)])),
    ...accentTokens(settings.accent, tone),
  });
  // A theme with light and dark gives both: the chosen tone, and the other one under alt-.
  const other = theme.baseTones.find((tone) => tone.tone !== base.tone);
  const alternative = other ? Object.entries(paint(other)).map(([name, value]) => [`alt-${name}`, value]) : [];

  return {
    ...theme.tokens,
    ...paint(base),
    ...Object.fromEntries(alternative),
    ...pick(theme.types, settings.type).tokens,
    ...pick(theme.corners, settings.corners).tokens,
    ...pick(theme.densities, settings.density).tokens,
    ...pick(theme.motions, settings.motion).tokens,
  };
}
