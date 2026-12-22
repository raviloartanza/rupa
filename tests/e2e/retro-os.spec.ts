import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Retro OS's landing page does with its own content, and how its windows behave.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/retro-os/${view}`);
  await page.waitForLoadState("networkidle");
};

test("restores the chosen draft once the bar has filled", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Tuesday 17:05/ }).click();
  await expect(page.getByRole("button", { name: /Tuesday 17:05/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".preview ins")).toHaveText("It began, as most things did, with the post.");
  await page.getByRole("button", { name: "Restore this draft" }).click();
  await expect(page.locator(".restore [role=status]")).toHaveText("Restored the draft from Tuesday 17:05.");
});

test("works out the room the settings take", async ({ page }) => {
  await open(page);
  const amount = page.locator(".window-space output");
  const before = await amount.textContent();
  await page.getByRole("radio", { name: "For good" }).check();
  await expect(amount).not.toHaveText(before!);
});

test("walks through setup to the end and back to the start", async ({ page }) => {
  await open(page);
  for (const name of ["Next", "Next", "Finish"]) await page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("#title-setup")).toHaveText("Savepoint is on watch");
  await page.getByRole("button", { name: "Run setup again" }).click();
  await expect(page.locator("#title-setup")).toHaveText("Three steps, then forget it");
});

test("rolls a window up to its title bar and down again", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Roll up readme.txt" });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("heading", { name: "Every draft you ever saved" })).toBeHidden();
  await button.click();
  await expect(page.getByRole("heading", { name: "Every draft you ever saved" })).toBeVisible();
});

test("rolls a window without moving its title bar from under the pointer", async ({ page }) => {
  await open(page);
  const bar = page.locator(".window-welcome .title-bar");
  const button = page.getByRole("button", { name: "Roll up readme.txt" });
  await button.scrollIntoViewIfNeeded();
  const top = async () => Math.round((await bar.boundingBox())!.y);
  const before = await top();
  await button.click();
  expect(await top()).toBe(before);
  await button.click();
  expect(await top()).toBe(before);
});

test("brings the window in use to the front and greys the others", async ({ page }) => {
  await open(page);
  await page.locator(".window-saving .window-body").click();
  await expect(page.locator(".window-saving")).toHaveAttribute("data-front", "");
  await expect(page.locator(".window-welcome")).toHaveAttribute("data-back", "");
});

test("drags a window by its title bar, never past the edge of the screen", async ({ page, viewport }) => {
  test.skip(viewport!.width < 1024, "a finger scrolls the page where windows stand in a column");
  await open(page);
  const window = page.locator(".window-saving");
  const bar = window.locator(".title-text");
  const before = (await window.boundingBox())!;
  const at = (await bar.boundingBox())!;
  await page.mouse.move(at.x + 5, at.y + 5);
  await page.mouse.down();
  await page.mouse.move(at.x - 120, at.y + 65, { steps: 5 });
  await page.mouse.up();
  const after = (await window.boundingBox())!;
  expect(Math.round(after.x - before.x)).toBe(-125);
  expect(Math.round(after.y - before.y)).toBe(60);
  await page.mouse.move(at.x - 120, at.y + 65);
  await page.mouse.down();
  await page.mouse.move(viewport!.width + 900, at.y + 65, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("keeps one accent action in sight", async ({ page }) => {
  await open(page);
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let top = 0; top < height; top += 200) {
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), top);
    const inSight = await page.locator(".button-primary").evaluateAll(
      (buttons) => buttons.filter((button) => button.getBoundingClientRect().bottom > 0 && button.getBoundingClientRect().top < window.innerHeight).length,
    );
    expect(inSight, `scrolled to ${top}`).toBeLessThanOrEqual(1);
  }
});

test("tells the chosen draft, the step, and the progress at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const version = page.locator(".version").nth(2);
  expect(await toldApart(version, () => version.evaluate((element) => element.setAttribute("aria-pressed", "false"))), "the chosen draft").toBeGreaterThan(60);
  const step = page.locator(".steps li").first();
  expect(await toldApart(step, () => step.evaluate((element) => element.removeAttribute("aria-current"))), "the step").toBeGreaterThan(60);
  const bar = page.locator(".window-saving .progress");
  expect(await toldApart(bar, () => bar.locator(".progress-fill").evaluate((element: HTMLElement) => (element.style.visibility = "hidden"))), "the bar").toBeGreaterThan(60);
});

test("shows the time at the end of the task bar", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T09:07:00"));
  for (const view of ["landing", "app"]) {
    await open(page, view);
    await expect(page.locator("[data-clock]")).toHaveText("09:07");
  }
});
