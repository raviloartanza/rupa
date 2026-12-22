// The themes still to be made (docs/research/theme-styles.md, The 15 themes), which hang
// as plain cloth until then. A temporary list: a theme leaves it by itself once a theme
// with its slug exists, and the file goes when all of them do.
import type { Mood } from "../engine/types";

export const COMING: readonly (readonly [name: string, mood: Mood])[] = [
  ["Swiss", "calm"],
  ["Japandi", "calm"],
  ["Art Deco", "refined"],
  ["Art Nouveau", "refined"],
  ["Neobrutalism", "bold"],
  ["Risograph", "bold"],
  ["Scrapbook", "playful"],
  ["Retro OS", "retro"],
  ["Synthwave", "retro"],
  ["Y2K Chrome", "futuristic"],
  ["Glassmorphism", "futuristic"],
  ["Terminal", "technical"],
  ["Blueprint", "technical"],
  ["Hardware", "technical"],
];

export const slugOf = (name: string) => name.toLowerCase().replaceAll(" ", "-");

export type Coming = { slug: string; name: string; mood: Mood };

export const comingAfter = (built: readonly { slug: string }[]): Coming[] =>
  COMING.map(([name, mood]) => ({ slug: slugOf(name), name, mood })).filter(
    (coming) => !built.some(({ slug }) => slug === coming.slug),
  );
