import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Neobrutalism does: a press shoves the blocks beside it and they come back, a sandwich is
// piled and weighed, the forbidden key gives in once, and under reduced motion nothing travels.
const open = async (page: Page) => {
  await page.goto("/frame/neobrutalism/landing");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

/** The offsets motion.js has written on the blocks beside one of them. */
const shoved = (page: Page, selector: string) => page.locator(selector).evaluateAll((all) => all.filter((one) => (one as HTMLElement).style.getPropertyValue("--shove-x") !== "").length);

test("shoves the neighbours of a pressed block, and lets them spring back", async ({ page }) => {
  await open(page);
  const rule = page.locator(".rule").nth(1);
  await rule.scrollIntoViewIfNeeded();
  await rule.getByRole("button", { name: "Argue with rule 2" }).press("Enter");
  await expect.poll(() => shoved(page, ".rule"), { intervals: [20] }).toBe(3);
  await expect(rule).toContainText("No. Bring a friend and a saw.");
  await expect.poll(() => shoved(page, ".rule")).toBe(0);
});

test("piles a sandwich, weighs it, and takes a layer out again", async ({ page }) => {
  await open(page);
  const scales = page.locator(".scales");
  await expect(scales).toContainText("11.2 cm");
  await expect(scales).toContainText("€ 8.60");
  await page.getByRole("button", { name: "Fried egg" }).click();
  await expect(scales).toContainText("12.6 cm");
  await expect(scales).toContainText("Lunch.");
  await page.getByRole("button", { name: "Take out Roast beef" }).click();
  await expect(scales).toContainText("10.4 cm");
  await expect(scales).toContainText("€ 7.10");
  await page.getByLabel("Name").fill("Sam");
  await page.getByRole("button", { name: "Shout it" }).click();
  await expect(page.locator(".heard")).toHaveText("Heard. Sam, 12:30: 10.4 cm, € 7.10. Bring both hands.");
});

test("gives in once to the key that says not to push it", async ({ page }) => {
  await open(page);
  const key = page.locator(".big-red");
  for (const answer of ["We did ask.", "The jars are rattling.", "Fine. Free pickle.", "Fine. Free pickle."]) {
    await key.click();
    await expect(key).toHaveText(answer);
  }
  await expect(page.locator(".pile")).toContainText("Whole pickles (free)");
  await expect(page.locator(".layer")).toHaveCount(6);
  await expect(page.locator(".scales")).toContainText("€ 8.60");
  await expect(page.locator(".count")).toHaveText("Pushed 4 times.");
});

test("drops each block once it is reached", async ({ page }) => {
  await open(page);
  const last = page.locator(".rule").last();
  await expect(last).toHaveAttribute("data-thud", "up");
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveAttribute("data-thud", "down");
});

test("moves nothing under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("[data-thud='up']")).toHaveCount(0);
  await page.locator(".big-red").click();
  expect(await shoved(page, ".landing *")).toBe(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("tells the chosen place and the ticked key at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const argue = page.locator(".rule .button").first();
  expect(await toldApart(argue, () => argue.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "an argued rule").toBeGreaterThan(60);
});
