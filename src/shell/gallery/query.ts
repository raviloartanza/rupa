// Search and filters (PRD, FR-03, FR-04): what a panel is found by, and how the two
// stand in the address. Pure; nothing here throws, and nothing that was not recognised
// goes on (docs/SECURITY.md, Input Validation).
import type { Mood, Theme, Tone, Use } from "../../engine/types";

export const MOODS: readonly Mood[] = ["calm", "refined", "bold", "playful", "retro", "futuristic", "technical"];
export const TONES: readonly Tone[] = ["light", "dark"];
export const USES: readonly Use[] = ["marketing", "product", "portfolio", "commerce", "events"];
const LONGEST = 60;

/** A theme as the gallery knows it. */
export type Panel = { slug: string; name: string; mood: Mood; words: string; tones: Tone[]; goodFor: Use[] };

export type Query = { q: string; mood: Mood | null; tone: Tone | null; use: Use | null };
export type Filter = "mood" | "tone" | "use";

export const NO_QUERY: Query = { q: "", mood: null, tone: null, use: null };

/** Lower case, without accents, hyphens and other marks as spaces. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();

export const panelOf = ({ slug, name, otherNames, mood, traits, baseTones, goodFor }: Theme): Panel => ({
  slug,
  name,
  mood,
  words: plain([name, ...otherNames, mood, ...traits].join(" ")),
  tones: [...new Set(baseTones.map(({ tone }) => tone))],
  goodFor,
});

/** Every word typed has to stand somewhere in what the panel is found by. */
export const matches = (panel: Panel, { q, mood, tone, use }: Query) =>
  (!mood || panel.mood === mood) &&
  (!tone || panel.tones.includes(tone)) &&
  (!use || panel.goodFor.includes(use)) &&
  plain(q)
    .split(" ")
    .every((word) => panel.words.includes(word));

export const filtering = ({ q, mood, tone, use }: Query) => Boolean(plain(q) || mood || tone || use);

/** How many themes would show if this label were pressed, with all else as it is. */
export const countOf = <Key extends Filter>(panels: readonly Panel[], query: Query, filter: Key, value: NonNullable<Query[Key]>) =>
  panels.filter((panel) => matches(panel, { ...query, [filter]: value })).length;

/** The address calls the use "for". */
export function parseQuery(params: URLSearchParams): Query {
  const known = <Value extends string>(name: string, values: readonly Value[]) =>
    values.find((value) => value === params.get(name)) ?? null;
  return {
    q: (params.get("q") ?? "").slice(0, LONGEST),
    mood: known("mood", MOODS),
    tone: known("tone", TONES),
    use: known("for", USES),
  };
}

export function queryToParams({ q, mood, tone, use }: Query): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, value] of [["q", q], ["mood", mood], ["tone", tone], ["for", use]] as const) {
    if (value) params.set(name, value);
  }
  return params;
}
