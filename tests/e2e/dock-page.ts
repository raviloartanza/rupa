// What the tests of a theme's dock share: its words for the theme's pages.
import { expect, type Page } from "@playwright/test";

const words = (page: Page) => page.getByRole("group", { name: "Theme dock" }).getByRole("navigation", { name: "Pages of the theme" });

export const pageWord = (page: Page, name: string) => words(page).getByRole("link", { name, exact: true });

/** A phone's dock draws together while the page is used, to the page in view alone: a press on
    its name opens it again. */
export async function openDock(page: Page) {
  const slim = page.locator(".dock[data-slim]");
  await expect(async () => {
    if (await slim.count()) await words(page).getByRole("link").filter({ visible: true }).click({ timeout: 1000 });
    await expect(slim).toHaveCount(0, { timeout: 1000 });
  }).toPass();
}

/** Presses a page's word, with the dock open. */
export async function toPage(page: Page, name: string) {
  await expect(async () => {
    await openDock(page);
    await pageWord(page, name).click({ timeout: 1000 });
  }).toPass();
}
