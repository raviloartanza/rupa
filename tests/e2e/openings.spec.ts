// A theme's opening (DESIGN.md, Into the theme): its scene comes in with a movement of its
// own, once, when the page is first seen. Kinetic Type's is held in its own tests.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { ready, withGraphics } from "./frame-page";

// Small, as every frame is drawn in software.
test.use({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 });

/** Loaded behind another tab: hidden until `window.seen(true)`, and hidden again by
    `window.seen(false)`. */
const behind = (page: Page) =>
  page.addInitScript(() => {
    let hidden = true;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    Object.assign(window, {
      seen: (on: boolean) => {
        hidden = !on;
        document.dispatchEvent(new Event("visibilitychange"));
      },
    });
  });
const seen = (page: Page, on = true) => page.evaluate((on) => (window as unknown as { seen: (on: boolean) => void }).seen(on), on);

const stage = async (page: Page) => sharp(await page.locator("[data-scene]").screenshot()).removeAlpha().resize(80, 50, { fit: "fill" }).raw().toBuffer();

/** The share of the stage that an eye finds changed. */
const changed = (before: Buffer, after: Buffer) => {
  let pixels = 0;
  for (let at = 0; at < before.length; at += 3) if (Math.max(...[0, 1, 2].map((i) => Math.abs(before[at + i] - after[at + i]))) > 16) pixels++;
  return (pixels * 3) / before.length;
};

async function hidden(page: Page, slug: string) {
  test.setTimeout(180_000); // a scene started in software
  await withGraphics(page);
  await behind(page);
  await page.goto(`/frame/${slug}`);
  await ready(page);
  await expect(page.locator("[data-scene] canvas")).toHaveCount(1);
  return stage(page);
}

test("brings Object Stage's lamp on only once the page is seen", async ({ page }) => {
  const dark = await hidden(page, "object-stage");
  // Nobody looks: nothing has come on.
  await page.waitForTimeout(2000);
  expect(changed(dark, await stage(page))).toBeLessThan(0.02);
  // Looked at for a while at a time, as a scene that rests is quick to photograph in software.
  const after = async () => {
    await seen(page);
    await page.waitForTimeout(5000);
    await seen(page, false);
    return changed(dark, await stage(page));
  };
  // A lamp in a dark room: most of the room stays near the ground's own colour.
  await expect.poll(after, { timeout: 120_000 }).toBeGreaterThan(0.08);
});

// The page comes to the scene on its ground: an opening that fell below it first would blink.
test("opens Object Stage from its ground, never darker than it", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await hidden(page, "object-stage");
  const ground = await page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--color-ground");
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  // A patch of the wall, well away from the lamp.
  const wall = async () => [...(await sharp(await page.screenshot({ clip: { x: 786, y: 150, width: 4, height: 4 } })).removeAlpha().raw().toBuffer())].slice(0, 3);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await seen(page);
  let darkest = [255, 255, 255];
  for (let i = 0; i < 16; i++) {
    await page.clock.fastForward(100);
    const now = await wall();
    darkest = darkest.map((value, at) => Math.min(value, now[at]));
  }
  for (const at of [0, 1, 2]) expect(darkest[at], `${darkest} against ${ground}`).toBeGreaterThanOrEqual(ground[at] - 6);
});

test("rolls Toy World's planet up, then lays its signs, only once the page is seen", async ({ page }) => {
  const before = await hidden(page, "toy-world");
  const laid = page.locator("[data-pin][data-laid]");
  /** How far into the night its sky stands. */
  const dusk = () => page.locator("[data-story]").evaluate((story) => (story as HTMLElement).style.getPropertyValue("--globe-night"));
  const waiting = await dusk();
  await page.waitForTimeout(2000);
  await expect(laid).toHaveCount(0);
  // No sign stands anywhere else first.
  await expect(page.locator("[data-pin]").first()).toBeHidden();
  await seen(page);
  await expect(laid).toHaveCount(4, { timeout: 60_000 });
  await seen(page, false);
  // The sky the words stand on is the same before the planet comes and after.
  expect(await dusk()).toBe(waiting);
  expect(changed(before, await stage(page))).toBeGreaterThan(0.15);
});

for (const slug of ["object-stage", "toy-world"])
  test(`shows ${slug} settled, with no opening, once its clock is held`, async ({ page }) => {
    test.setTimeout(180_000);
    await withGraphics(page);
    await page.addInitScript(() => void (window.rupaHeld = true));
    await page.goto(`/frame/${slug}`);
    await page.waitForFunction(() => window.rupaClock, undefined, { timeout: 120_000 });
    await page.evaluate(() => window.rupaClock!.seek(0));
    const settled = await stage(page);
    await page.evaluate(() => window.rupaClock!.seek(0.001));
    expect(changed(settled, await stage(page))).toBeLessThan(0.02);
    // Under reduced motion the same picture stands without the clock.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => void (window.rupaHeld = false));
    await page.reload();
    await ready(page);
    await expect.poll(async () => changed(settled, await stage(page)), { timeout: 60_000 }).toBeLessThan(0.05);
  });
