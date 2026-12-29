// What the tests of a theme's dock share: its icons for the theme's two pages.
import { expect, type Page } from "@playwright/test";

const pages = (page: Page) => page.getByRole("group", { name: "Theme dock" }).getByRole("navigation", { name: "Pages of the theme" });

export const pageLink = (page: Page, name: string) => pages(page).getByRole("link", { name, exact: true });

/** A phone's dock draws together while the page is used, to the page in view alone: a press on
    its icon opens it again. */
export async function openDock(page: Page) {
  const slim = page.locator(".dock[data-slim]");
  await expect(async () => {
    if (await slim.count()) await pages(page).getByRole("link").filter({ visible: true }).click({ timeout: 1000 });
    await expect(slim).toHaveCount(0, { timeout: 1000 });
  }).toPass();
}

/** Presses a page's icon, with the dock open. */
export async function toPage(page: Page, name: string) {
  await expect(async () => {
    await openDock(page);
    await pageLink(page, name).click({ timeout: 1000 });
  }).toPass();
}
