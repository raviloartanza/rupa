// What the fitting room's tests share.
import { expect, type Page } from "@playwright/test";
import { resolve } from "../../src/engine/resolve";
import { defaultSettings } from "../../src/engine/settings";
import type { SettingName, Settings, Theme } from "../../src/engine/types";

export const TITLES = { accent: "Accent", base: "Base tone", type: "Type", corners: "Corners", density: "Density", motion: "Motion" } as const;
export const LISTS = { base: "baseTones", type: "types", corners: "corners", density: "densities", motion: "motions" } as const;
export const NAMED = Object.keys(LISTS) as (keyof typeof LISTS)[];

export const aside = (page: Page) => page.getByRole("complementary", { name: "Alterations" });
export const sheet = (page: Page) => page.getByRole("dialog", { name: "The pattern" });
export const curtain = (page: Page) => page.locator(".curtain");

/** Opens a room and waits until its frame stands open. */
export async function openRoom(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
}

/** Brings a setting into view, as a phone holds one at a time behind its tab. */
export async function turnTo(page: Page, name: SettingName) {
  const tab = page.getByRole("tab", { name: new RegExp(`^${TITLES[name]}`) });
  if (await tab.isVisible()) await tab.click();
}

export const radio = (page: Page, name: keyof typeof LISTS, option: string) =>
  aside(page).locator(`input[name="setting-${name}"][value="${option}"]`);

export async function choose(page: Page, name: keyof typeof LISTS, option: string) {
  await turnTo(page, name);
  await radio(page, name, option).check();
}

export async function dye(page: Page, hex: string) {
  await turnTo(page, "accent");
  await page.getByRole("textbox", { name: "Accent as hex digits" }).fill(hex);
}

/** A fitting that alters every setting the theme lets go: its second option each. */
export function altered(theme: Theme): Settings {
  const settings = defaultSettings(theme);
  for (const name of NAMED) if (!theme.locks[name]) settings[name] = theme[LISTS[name]][1].id;
  return settings;
}

/** The custom properties the frame wears, and whether they are those of the settings. */
export async function wears(page: Page, theme: Theme, settings: Settings) {
  const tokens = resolve(theme, settings);
  await expect
    .poll(
      () =>
        page.frameLocator("iframe").locator("html").evaluate(
          (root, names) => Object.fromEntries(names.map((name) => [name, (root as HTMLElement).style.getPropertyValue(`--${name}`)])),
          Object.keys(tokens),
        ),
      { message: "the frame wears the fitting" },
    )
    .toEqual(tokens);
}
