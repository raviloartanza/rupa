// Settings to and from an address. Nothing here throws, and nothing that was not
// recognised goes on (docs/SECURITY.md, Input Validation).
import { hexToOklch, oklchToHex, type Oklch } from "./colour";
import type { Settings, Theme } from "./types";

/** Each setting chosen by id, with the theme's list of its options. */
const LISTS = { base: "baseTones", type: "types", corners: "corners", density: "densities", motion: "motions" } as const;

const names = Object.keys(LISTS) as (keyof typeof LISTS)[];

const hex = (colour: Oklch) => oklchToHex(colour).slice(1);

export function defaultSettings(theme: Theme): Settings {
  const first = Object.fromEntries(names.map((name) => [name, theme[LISTS[name]][0].id]));
  return { accent: theme.accent, ...(first as Omit<Settings, "accent">) };
}

export function parseSettings(theme: Theme, params: URLSearchParams): Settings {
  const settings = defaultSettings(theme);
  const accent = params.get("accent")?.toLowerCase();
  if (!theme.locks.accent && accent && /^[0-9a-f]{6}$/.test(accent) && accent !== hex(theme.accent)) {
    settings.accent = hexToOklch(accent);
  }
  for (const name of names) {
    const id = params.get(name);
    if (!theme.locks[name] && theme[LISTS[name]].some((option) => option.id === id)) settings[name] = id!;
  }
  return settings;
}

/** Only what differs from the default cut. */
export function settingsToParams(theme: Theme, settings: Settings): URLSearchParams {
  const standard = defaultSettings(theme);
  const params = new URLSearchParams();
  if (!theme.locks.accent && hex(settings.accent) !== hex(standard.accent)) params.set("accent", hex(settings.accent));
  for (const name of names) {
    if (!theme.locks[name] && settings[name] !== standard[name]) params.set(name, settings[name]);
  }
  return params;
}

/** What a message or the storage holds, checked by the same parser as an address. */
export function checkSettings(theme: Theme, value: unknown): Settings {
  const params = new URLSearchParams();
  if (typeof value === "object" && value !== null) {
    const own = (name: string): unknown => (Object.hasOwn(value, name) ? (value as Record<string, unknown>)[name] : undefined);
    const accent = own("accent");
    if (Array.isArray(accent) && accent.length === 3 && accent.every(Number.isFinite)) {
      params.set("accent", hex(accent as Oklch));
    }
    for (const name of names) {
      const id = own(name);
      if (typeof id === "string") params.set(name, id);
    }
  }
  return parseSettings(theme, params);
}
