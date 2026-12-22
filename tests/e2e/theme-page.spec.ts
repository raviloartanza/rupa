// The first page of a theme (PRD, FR-07), until the fitting room takes its address.
import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";

for (const theme of themes) {
  test(`${theme.name}: says who it is and shows both views in its frame`, async ({ page }) => {
    await page.goto(`/themes/${theme.slug}`);
    await expect(page).toHaveTitle(`${theme.name} | Rupa`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(theme.name);
    await expect(page.getByRole("main")).toContainText(theme.summary);
    const frame = page.locator("iframe");
    await expect(frame).toHaveAttribute("title", `${theme.name}, landing`);
    await expect(frame).toHaveAttribute("src", `/frame/${theme.slug}/landing`);
    await page.getByRole("button", { name: "App screen" }).click();
    await expect(frame).toHaveAttribute("title", `${theme.name}, app screen`);
    await expect(frame).toHaveAttribute("src", `/frame/${theme.slug}/app`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test(`${theme.name}: the frame is a true laptop page from the tablet up, and the phone's view on the phone`, async ({ page, viewport }) => {
    await page.goto(`/themes/${theme.slug}`);
    const inside = () => page.frameLocator("iframe").locator("html").evaluate((root) => root.ownerDocument.defaultView!.innerWidth);
    await expect.poll(inside).toBeGreaterThan(0);
    if (viewport!.width >= 768) await expect.poll(inside).toBe(1440);
    else expect(await inside()).toBeLessThanOrEqual(viewport!.width);
  });
}

test("an unknown theme is not found", async ({ page }) => {
  const response = await page.goto("/themes/no-such-theme");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | Rupa");
});
