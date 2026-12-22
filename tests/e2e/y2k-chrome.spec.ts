// What Y2K Chrome does: drops of liquid metal are tapped or carried into the message and merge
// with it, the reflection follows the pointer, a highlight sweeps the metal, a shell is picked,
// and the order knows which.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

const open = async (page: Page, query = "") => {
  await page.goto(`/frame/y2k-chrome/landing${query}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // The script arrives after the page: once it has drawn the pool, it is listening.
  await expect(page.locator("[data-pool]")).toHaveAttribute("data-liquid", "");
};

const calm = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
};

const drop = (page: Page, word: string) => page.locator(".pool").getByRole("button", { name: word, exact: true });
const necks = (page: Page) => page.locator('[data-liquid="necks"]').getAttribute("d");
const middle = async (part: Locator) => {
  const box = (await part.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("pours a drop into the message, and pulls it out again", async ({ page }) => {
  await calm(page);
  const message = page.locator(".core");
  await expect(message).toContainText("empty");
  await expect(page.getByRole("button", { name: "Send to Juno" })).toBeDisabled();
  await drop(page, "come out").click();
  await drop(page, "hi").click();
  await expect(drop(page, "hi")).toHaveAttribute("aria-pressed", "true");
  await expect(message).toContainText("come out, hi");
  await drop(page, "come out").click();
  await expect(message).not.toContainText("come out");
});

test("joins a poured drop to the message with a neck of metal", async ({ page }) => {
  await calm(page);
  await expect.poll(() => necks(page)).toBe("");
  const before = await middle(drop(page, "hi"));
  await drop(page, "hi").click();
  await expect.poll(() => necks(page)).toContain("C");
  // Under reduced motion it is there at once, and nothing is left running.
  expect(await middle(drop(page, "hi"))).not.toEqual(before);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("draws the neck however a drop comes to be pressed, not only by a press on it", async ({ page }) => {
  await calm(page);
  await drop(page, "hi").evaluate((element) => element.setAttribute("aria-pressed", "true"));
  await expect.poll(() => necks(page)).toContain("C");
});

test("pours a drop that is carried into the middle, and only then", async ({ page }) => {
  await calm(page);
  const part = drop(page, "5 min");
  await part.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const [from, to] = [await middle(part), await middle(page.locator(".core"))];
  // A short carry that stops well short of the middle changes nothing.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 12, from.y + 12, { steps: 3 });
  await page.mouse.up();
  await expect(part).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(part).toHaveAttribute("aria-pressed", "true");
});

test("sends the message and says so", async ({ page }) => {
  await calm(page);
  await drop(page, "miss you").click();
  await page.getByRole("button", { name: "Send to Juno" }).click();
  await expect(page.locator(".sent")).toContainText("Sent to Juno");
});

test("picks a shell, and the order knows which", async ({ page }) => {
  await calm(page);
  const shell = page.locator('[data-shell="tangerine"]');
  await shell.click();
  await expect(shell).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Shell", { exact: true })).toHaveValue("tangerine");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByRole("button", { name: "Pour mine" }).click();
  await expect(page.locator(".poured")).toContainText("Sam");
  await expect(page.locator(".poured")).toContainText("tangerine");
});

test("turns the reflection toward the pointer", async ({ page, isMobile }) => {
  test.skip(isMobile, "a finger does not hover");
  await open(page);
  const key = page.locator(".hero .button-primary");
  const at = () => key.evaluate((element) => Number(element.style.getPropertyValue("--mx") || "0.5"));
  const box = (await key.boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await expect.poll(at).toBeLessThan(0.2);
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await expect.poll(at).toBeGreaterThan(0.8);
});

test("sweeps a highlight across the metal when it is pointed at", async ({ page, isMobile }) => {
  test.skip(isMobile, "a finger does not hover");
  await open(page);
  const key = page.locator(".hero .button-primary");
  // The first sweep, at arrival, ends by itself.
  await expect(key).not.toHaveAttribute("data-sweeping", "");
  await key.hover();
  await expect(key).toHaveAttribute("data-sweeping", "");
  await expect(key).not.toHaveAttribute("data-sweeping", "");
});

for (const base of ["", "?base=midnight"]) {
  test(`tells a poured drop and a picked shell at 3:1 or more ${base || "by day"}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, base);
    for (const part of [page.locator(".drop").first(), page.locator(".casing").last()]) {
      expect(await toldApart(part, () => part.evaluate((element) => element.setAttribute("aria-pressed", "true")))).toBeGreaterThan(60);
    }
  });
}

test("does not widen the page", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
