// An address with nothing behind it (PRD, FR-26): the shell's look, a hanger that swings
// empty, and the way back.
import { expect, test, type Page } from "@playwright/test";
import { draw } from "./draw";

/** An address no route answers, and a theme there is not. */
const nowhere = ["/no-such-page", "/themes/no-such-theme"];

const ground = (page: Page) => page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
const tilt = (page: Page) =>
  page.locator(".loose-breath, .empty-hanger").evaluateAll((all) => all.map((element) => `${getComputedStyle(element).rotate} ${getComputedStyle(element).transform}`).join(" "));
/** How the hanger is swung and turned by its physics: nothing once it rests. */
const swung = (page: Page) => page.locator(".missing .empty-hanger").evaluate((element) => (element as HTMLElement).style.transform);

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

test("the empty hanger is flicked along its rail, swings, and comes to rest on it", async ({ page, hasTouch }) => {
  await page.goto("/no-such-page");
  await page.waitForLoadState("networkidle");
  const hanger = page.locator(".missing .loose");
  // It is left alone until it hangs at rest.
  await expect.poll(() => swung(page), { timeout: 10_000 }).toBe("");
  const start = (await hanger.boundingBox())!;
  const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
  await draw(page, from, { x: from.x - 60, y: from.y }, hasTouch);
  await expect.poll(() => swung(page)).not.toBe("");
  await expect.poll(async () => (await hanger.boundingBox())!.x).toBeLessThan(start.x - 30);
  // However hard it was thrown, it rests on the rail.
  await expect.poll(() => swung(page), { timeout: 10_000 }).toBe("");
  const rail = (await page.locator(".missing-rail").boundingBox())!;
  const end = (await hanger.boundingBox())!;
  expect(end.x).toBeGreaterThanOrEqual(rail.x - 1);
  expect(end.x + end.width).toBeLessThanOrEqual(rail.x + rail.width + 1);
});

test("the empty hanger is nudged by a pointer that passes over it", async ({ page, hasTouch }) => {
  test.skip(hasTouch, "a pointer that hovers");
  await page.goto("/no-such-page");
  await page.waitForLoadState("networkidle");
  await expect.poll(() => swung(page), { timeout: 10_000 }).toBe("");
  const box = (await page.locator(".missing .loose").boundingBox())!;
  await page.mouse.move(box.x - 40, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await expect.poll(() => swung(page)).not.toBe("");
});

test("under reduced motion the hanger cannot be set swinging", async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/no-such-page");
  await page.waitForLoadState("networkidle");
  const hanger = page.locator(".missing .loose");
  const start = (await hanger.boundingBox())!;
  const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
  await draw(page, from, { x: from.x - 60, y: from.y }, hasTouch);
  await page.waitForTimeout(300);
  expect(await swung(page)).toBe("");
  expect((await hanger.boundingBox())!.x).toBeCloseTo(start.x, 0);
});
