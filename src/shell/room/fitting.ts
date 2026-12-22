// A fitting (PRD, FR-09 to FR-16): where its settings come from, what of it is kept, and
// which themes stand on either side. Pure; every value from outside goes through the
// engine's parser (docs/SECURITY.md, Input Validation).
import { hexToOklch } from "../../engine/colour";
import { checkSettings, defaultSettings, parseSettings, settingsToParams } from "../../engine/settings";
import type { SettingName, Settings, Theme } from "../../engine/types";
import { matches, type Panel, type Query } from "../gallery/query";

/** The six, in the order they stand. */
export const SETTINGS: SettingName[] = ["accent", "base", "type", "corners", "density", "motion"];

function kept(theme: Theme, stored: string | null): Settings {
  if (!stored) return defaultSettings(theme);
  try {
    return checkSettings(theme, JSON.parse(stored));
  } catch {
    return defaultSettings(theme);
  }
}

/** An address that carries a fitting wins; else what the browser kept; else the default cut. */
export function openFitting(theme: Theme, search: string, stored: string | null): Settings {
  const params = new URLSearchParams(search);
  return SETTINGS.some((name) => params.has(name)) ? parseSettings(theme, params) : kept(theme, stored);
}

/** What the browser keeps of a fitting: only what differs, and nothing for the default cut. */
export function storedFitting(theme: Theme, settings: Settings): string | null {
  const differs = [...settingsToParams(theme, settings).keys()] as SettingName[];
  return differs.length ? JSON.stringify(Object.fromEntries(differs.map((name) => [name, settings[name]]))) : null;
}

/** The fitting's part of an address: `?accent=…`, or nothing for the default cut. */
export function fittingSearch(theme: Theme, settings: Settings): string {
  const params = settingsToParams(theme, settings);
  return params.size ? `?${params}` : "";
}

export const changedSettings = (theme: Theme, settings: Settings) => [...settingsToParams(theme, settings).keys()] as SettingName[];

/** What a control gives, as a change of settings: an option's id, or an accent as `#rrggbb`. */
export const change = (name: SettingName, value: string): Partial<Settings> =>
  name === "accent" ? { accent: hexToOklch(value) } : { [name]: value };

/** A changed fitting, as the frame will read it: a lock holds, and a colour is its six digits. */
export const alter = (theme: Theme, settings: Settings, change: Partial<Settings>): Settings =>
  checkSettings(theme, { ...settings, ...change });

/** One setting, or all of them, back to the default cut. */
export const reset = (theme: Theme, settings: Settings, name?: SettingName): Settings =>
  name ? alter(theme, settings, { [name]: defaultSettings(theme)[name] }) : defaultSettings(theme);

/**
 * The previous and the next theme within the search and filters, going round. A theme
 * they leave out goes round all of them.
 */
export function neighbours(panels: readonly Panel[], query: Query, slug: string): { previous?: Panel; next?: Panel } {
  const found = panels.filter((panel) => matches(panel, query));
  const among = found.some((panel) => panel.slug === slug) ? found : panels;
  const at = among.findIndex((panel) => panel.slug === slug);
  if (at < 0 || among.length < 2) return {};
  return { previous: among[(at - 1 + among.length) % among.length], next: among[(at + 1) % among.length] };
}
