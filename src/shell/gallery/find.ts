// Search, filters, and the gallery's address (PRD, FR-04 to FR-08). Pure, and takes nothing
// it does not know (docs/SECURITY.md, Input Validation).
import { KINDS, MOODS, type Kind, type Mood, type Tone } from "../../engine/types";
import type { Entry } from "./entries";

export const TONES = ["light", "dark"] as const satisfies readonly Tone[];

export const LABELS: { kind: Record<Kind, string>; mood: Record<Mood, string>; tone: Record<Tone, string> } = {
  kind: {
    "work-tools": "Work tools",
    shops: "Shops",
    finance: "Finance",
    learning: "Learning",
    media: "Media",
    events: "Events",
    portfolios: "Portfolios",
    stays: "Stays",
    "developer-tools": "Developer tools",
  },
  mood: { calm: "Calm", refined: "Refined", bold: "Bold", playful: "Playful", futuristic: "Futuristic", technical: "Technical" },
  tone: { light: "Light", dark: "Dark" },
};

/** The groups of filters, in the order they are shown, each with its values in theirs. */
export const GROUPS = { kind: KINDS, mood: MOODS, tone: TONES } as const;
export type Group = keyof typeof GROUPS;
export const GROUP_NAMES: Record<Group, string> = { kind: "Kind", mood: "Mood", tone: "Tone" };
const GROUP_LIST = Object.keys(GROUPS) as Group[];

export type Query = { q: string; kind: Kind[]; mood: Mood[]; tone: Tone[] };
export const NOTHING: Query = { q: "", kind: [], mood: [], tone: [] };

/** A search is cut at this many characters. */
export const LONGEST = 60;

/** The values of a group that are among those asked for, in the group's own order. */
const known = <Value extends string>(values: readonly Value[], asked: readonly string[]) => values.filter((value) => asked.includes(value));

/** `?q=&kind=&mood=&tone=`, each filter once for every label that is on. */
export const readQuery = (params: URLSearchParams): Query => ({
  q: (params.get("q") ?? "").slice(0, LONGEST),
  kind: known(KINDS, params.getAll("kind")),
  mood: known(MOODS, params.getAll("mood")),
  tone: known(TONES, params.getAll("tone")),
});

export function writeQuery(query: Query): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  for (const group of GROUP_LIST) for (const value of query[group]) params.append(group, value);
  const text = params.toString();
  return text && `?${text}`;
}

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export const isOn = (query: Query) => wordsOf(query.q).length > 0 || GROUP_LIST.some((group) => query[group].length > 0);

/** Every word typed begins a word of the theme's names, mood, kinds, traits, or tone. */
function searched(entry: Entry, asked: readonly string[]) {
  if (!asked.length) return true;
  const own = wordsOf([entry.name, ...entry.otherNames, entry.mood, ...entry.kinds.map((kind) => LABELS.kind[kind]), ...entry.traits, entry.tone].join(" "));
  return asked.every((word) => own.some((one) => one.startsWith(word)));
}

const labelsOf = (entry: Entry, group: Group): readonly string[] => (group === "kind" ? entry.kinds : [entry[group]]);

/** Any of a group's labels that are on, and every group that has one. */
const filtered = (entry: Entry, query: Query, but?: Group) =>
  GROUP_LIST.every((group) => group === but || !query[group].length || (query[group] as string[]).some((value) => labelsOf(entry, group).includes(value)));

export function matching<Item extends Entry>(entries: readonly Item[], query: Query): Item[] {
  const asked = wordsOf(query.q);
  return entries.filter((entry) => filtered(entry, query) && searched(entry, asked));
}

/** The one a search flies to first: a theme whose name it finds, else the first found. */
export function firstOf<Item extends Entry>(found: readonly Item[], q: string): Item | undefined {
  const asked = wordsOf(q);
  return found.find((entry) => asked.every((word) => wordsOf(entry.name).some((one) => one.startsWith(word)))) ?? found[0];
}

type Counts = { [Name in Group]: Record<(typeof GROUPS)[Name][number], number> };

/** What each label would find beside the search and the labels of the other groups. */
export function countsOf(entries: readonly Entry[], query: Query): Counts {
  const asked = wordsOf(query.q);
  return Object.fromEntries(
    GROUP_LIST.map((group) => {
      const beside = entries.filter((entry) => searched(entry, asked) && filtered(entry, query, group));
      return [group, Object.fromEntries(GROUPS[group].map((value) => [value, beside.filter((entry) => labelsOf(entry, group).includes(value)).length]))];
    }),
  ) as Counts;
}

export function toggle<Name extends Group>(query: Query, group: Name, value: Query[Name][number]): Query {
  const on = query[group] as string[];
  const next = on.includes(value) ? on.filter((one) => one !== value) : [...on, value];
  return { ...query, [group]: known(GROUPS[group] as readonly string[], next) };
}
