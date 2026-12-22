import { expect, test, type Page } from "@playwright/test";

// What Blueprint does: the sheet measures what it marks and what is pointed at, each view is
// drawn once, a gear is sized with dimensions that follow, and the gear stage goes together
// when it is pressed.
const open = async (page: Page) => {
  await page.goto("/frame/blueprint/landing");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

/** The figures on the dimension lines that run across. */
const across = (page: Page) => page.locator(".dims .dim-w b").allTextContents();
const widthOf = async (page: Page, selector: string) => String(Math.round((await page.locator(selector).first().boundingBox())!.width));

test("writes the real width of what it marks, and follows a change of window", async ({ page }) => {
  await open(page);
  await expect.poll(async () => (await across(page)).includes(await widthOf(page, ".display"))).toBe(true);
  const before = await widthOf(page, ".display");
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - (width > 1000 ? 340 : 60), height });
  await expect.poll(() => widthOf(page, ".display")).not.toBe(before);
  await expect.poll(async () => (await across(page)).includes(await widthOf(page, ".display"))).toBe(true);
});

test("measures whatever holds the focus", async ({ page }) => {
  await open(page);
  const key = page.getByRole("button", { name: "3 mm" });
  const wide = String(Math.round((await key.boundingBox())!.width));
  expect(await across(page)).not.toContain(wide);
  await key.focus();
  await expect.poll(() => across(page)).toContain(wide);
});

test("draws each view once, and leaves it drawn", async ({ page }) => {
  await open(page);
  const length = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let at = 0; at <= length; at += 300) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), at);
    await page.waitForTimeout(60);
  }
  await expect(page.locator(".trace")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator("[data-pen]")).toHaveCount(0);
});

test("sizes a gear, with dimensions that follow", async ({ page }) => {
  await open(page);
  const gear = page.locator(".gear");
  await expect(gear).toContainText("Ø 52.0");
  await expect(gear).toContainText("PCD 48.0");
  await page.getByRole("slider", { name: /Teeth/ }).fill("40");
  await page.getByRole("button", { name: "3 mm" }).click();
  await expect(gear).toContainText("Ø 126.0");
  await expect(gear).toContainText("PCD 120.0");
  await expect(page.locator(".sums")).toContainText("112.5 mm");
  await expect(page.getByText("Front view, scale 1:1")).toBeVisible();
  await page.getByRole("button", { name: "Steel" }).click();
  await expect(page.locator(".sums")).toContainText("€ 213");
  await page.getByRole("button", { name: "Ask for the drawing" }).click();
  await expect(page.locator(".answer")).toHaveText("Noted: 40 teeth, module 3, in steel. Write to drawings@quillon.example with a photograph of the old one.");
});

test("puts the gear stage together when pressed", async ({ page }) => {
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  await page.waitForTimeout(400);
  const apart = await stage.locator("canvas").screenshot();
  await stage.click();
  await expect.poll(async () => (await stage.locator("canvas").screenshot()).equals(apart)).toBe(false);
});

test("has its dimensions there, and draws nothing, under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect.poll(async () => (await across(page)).includes(await widthOf(page, ".display"))).toBe(true);
  await expect(page.locator(".trace, [data-pen]")).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
});
