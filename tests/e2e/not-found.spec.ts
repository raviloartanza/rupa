// An address with nothing behind it (PRD, FR-29).
import { expect, test } from "@playwright/test";

for (const path of ["/no-such-page", "/themes/no-such-theme"]) {
  test(`${path}: says the page does not exist, and leads back to the gallery`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Page not found | Rupa");
    await expect(page.getByRole("heading", { level: 1, name: "This page does not exist." })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const back = page.getByRole("link", { name: "Back to the gallery" });
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await back.click();
    await expect(page).toHaveURL("/");
    expect(errors).toEqual([]);
  });
}
