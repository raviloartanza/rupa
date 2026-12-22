import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Japandi does: the window light drifts as the page is read, mats arrive once and a press
// leaves one ring, the chosen room takes the large place, a stone is set for every night, and
// the stones of the first mat rock when touched.
const open = async (page: Page) => {
  await page.goto("/frame/japandi/landing");
  await page.waitForLoadState("networkidle");
};

const light = (page: Page) => page.locator(".window-light").evaluate((element) => getComputedStyle(element).transform);
const toEnd = (page: Page) => page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));

test("lets the window light drift as the page is read", async ({ page }) => {
  await open(page);
  const day = () => page.evaluate(() => Number(document.documentElement.style.getPropertyValue("--day")));
  await expect.poll(day).toBe(0);
  const morning = await light(page);
  await toEnd(page);
  await expect.poll(day).toBe(1);
  await expect.poll(() => light(page)).not.toBe(morning);
});

test("brings each mat in once, and hides nothing that was read", async ({ page }) => {
  await open(page);
  const away = page.locator("[data-away]");
  expect(await away.count()).toBeGreaterThan(0);
  const length = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let at = 0; at <= length; at += 300) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), at);
    await page.waitForTimeout(40);
  }
  await expect(away).toHaveCount(0);
});

test("leaves one ring on a pressed control, then none", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Set a stone" });
  await button.click();
  await expect(button.locator(".ripple")).toHaveCount(1);
  await expect(button.locator(".ripple")).toHaveCount(0, { timeout: 10_000 });
});

test("gives the chosen room the large place", async ({ page }) => {
  await open(page);
  const room = (name: string) => page.locator(`[data-room="${name}"]`);
  const area = async (name: string) => {
    const box = (await room(name).boundingBox())!;
    return box.width * box.height;
  };
  const choose = page.getByRole("button", { name: /the Stone room/ });
  await choose.scrollIntoViewIfNeeded();
  await choose.click();
  await expect(choose).toHaveAttribute("aria-pressed", "true");
  await expect(choose).toHaveText("Chosen");
  await expect(room("stone")).toHaveAttribute("data-chosen", "");
  await expect(room("cedar")).not.toHaveAttribute("data-chosen", "");
  const wide = page.viewportSize()!.width >= 768;
  if (wide) await expect.poll(async () => (await area("stone")) / (await area("cedar"))).toBeGreaterThan(1.3);
  await expect.poll(async () => (await room("stone").boundingBox())!.y).toBeLessThanOrEqual((await room("cedar").boundingBox())!.y);
});

test("sets a stone for every night, and counts the price in the chosen room", async ({ page }) => {
  await open(page);
  const stones = page.locator(".pebble");
  const total = page.locator(".total");
  const set = page.getByRole("button", { name: "Set a stone" });
  const lift = page.getByRole("button", { name: "Lift a stone" });
  await expect(stones).toHaveCount(2);
  await expect(total).toContainText("2 nights");
  await expect(total).toContainText("€ 280 in the Cedar room");
  await set.click();
  await expect(stones).toHaveCount(3);
  await page.getByRole("button", { name: "Choose the Paper room" }).click();
  await expect(total).toContainText("€ 360 in the Paper room");
  for (let i = 0; i < 4; i++) await set.click();
  await expect(stones).toHaveCount(7);
  await expect(set).toBeDisabled();
  for (let i = 0; i < 6; i++) await lift.click();
  await expect(total).toContainText("1 night");
  await expect(total).not.toContainText("1 nights");
  await expect(lift).toBeDisabled();
});

test("answers a request to stay, and takes the answer back when it changes", async ({ page }) => {
  await open(page);
  const answer = page.locator(".answer");
  await page.getByLabel("Arrive on").selectOption("5 February");
  await page.getByRole("button", { name: "Ask to stay" }).click();
  await expect(answer).toHaveText("Held for you: 2 nights in the Cedar room from 5 February. Write to stay@nagi.example to confirm.");
  await page.getByRole("button", { name: "Set a stone" }).click();
  await expect(answer).toHaveText("");
});

test("rocks the top stone when the stones are touched, and lets it rest", async ({ page }) => {
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  await expect(stage).not.toHaveAttribute("data-rocking", "");
  await stage.click();
  await expect(stage).toHaveAttribute("data-rocking", "");
  await expect(stage).not.toHaveAttribute("data-rocking", "", { timeout: 30_000 });
});

test("turns the top stone in place of rocking it under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  await page.waitForTimeout(300);
  const before = await stage.locator("canvas").screenshot();
  await stage.click();
  await expect(stage).not.toHaveAttribute("data-rocking", "");
  await expect.poll(async () => (await stage.locator("canvas").screenshot()).equals(before)).toBe(false);
});

test("drifts, arrives, and ripples nothing under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("[data-away]")).toHaveCount(0);
  const morning = await light(page);
  await toEnd(page);
  await page.waitForTimeout(200);
  expect(await light(page)).toBe(morning);
  await page.getByRole("button", { name: "Set a stone" }).click();
  await expect(page.locator(".ripple")).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
});

test("tells a chosen room by 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const button = page.getByRole("button", { name: "Choose the Paper room" });
  await button.scrollIntoViewIfNeeded();
  const press = () => button.evaluate((element) => element.setAttribute("aria-pressed", "true"));
  expect(await toldApart(button, press)).toBeGreaterThan(60);
});
