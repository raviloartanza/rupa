// What the gallery reads from and writes to the visitor's browser. Storage is as
// untrusted as an address, and may refuse: then nothing is remembered.
import { checkSettings, settingsToParams } from "../engine/settings";
import type { Theme } from "../engine/types";

export type Arrangement = "rail" | "wall";

export const ARRANGEMENT_KEY = "rupa.arrangement";
export const fittingKey = (slug: string) => `rupa.fitting.${slug}`;

export const readArrangement = (stored: unknown): Arrangement => (stored === "wall" ? "wall" : "rail");

/** True when the stored fitting differs from the theme's default cut. */
export function isAltered(theme: Theme, stored: string | null): boolean {
  if (!stored) return false;
  try {
    return settingsToParams(theme, checkSettings(theme, JSON.parse(stored))).size > 0;
  } catch {
    return false;
  }
}

export function recall(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function keep(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // A browser that refuses storage still works; it just forgets.
  }
}

export function forget(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing was kept.
  }
}
