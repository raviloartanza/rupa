// An address with nothing behind it (PRD, FR-26): the shell's look, a hanger that swings
// empty, and the way back.
import { expect, test, type Page } from "@playwright/test";

/** An address no route answers, and a theme there is not. */
const nowhere = ["/no-such-page", "/themes/no-such-theme"];

const ground = (page: Page) => page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
const tilt = (page: Page) =>
  page.locator(".missing-hanger, .empty-hanger").evaluateAll((all) => all.map((element) => getComputedStyle(element).rotate).join(" "));

for (const path of nowhere) {
  test(`${path}: says there is nothing here, with an empty hanger and the way back`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Page not found | Rupa");
    await expect(page.getByRole("heading", { level: 1, name: "This page does not exist." })).toBeVisible();
    await expect(page.locator(".missing .hanger")).toBeVisible();
    await expect(page.locator(".missing .rail-line")).toBeVisible();
    // It swings.
    const before = await tilt(page);
    await expect.poll(() => tilt(page)).not.toBe(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    await page.getByRole("link", { name: "Back to the rail" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("list", { name: "Themes" })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("wears the mode the visitor chose, before the first paint and by the cord", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/no-such-page");
  const day = await ground(page);
  // From the system's mode in a light system, the next is Evening.
  await page.getByRole("button", { name: /^Mode/ }).click();
  await expect.poll(() => ground(page)).not.toBe(day);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "evening");
  await expect.poll(() => ground(page)).not.toBe(day);
});

test("stands still under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/no-such-page");
  const before = await tilt(page);
  await page.waitForTimeout(600);
  expect(await tilt(page)).toBe(before);
});
