// Liquid Glass's page: its liquid lies in the page and not in the window, and its bar stays at the
// top of the window (content/themes/liquid-glass.md).
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { ready, withGraphics } from "./frame-page";

const settle = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const scrollTo = (page: Page, y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
const raw = async (png: Buffer) => sharp(png).removeAlpha().raw().toBuffer();

/** The share of channels that differ by more than a step or two of eight bits. */
const apart = (one: Buffer, two: Buffer) => one.reduce((count, value, i) => count + (Math.abs(value - two[i]) > 2 ? 1 : 0), 0) / one.length;

test("holds Liquid Glass's liquid to the page: the same at every scroll, with the browser's bar in and out", async ({ page }, info) => {
  test.skip(info.project.name === "tablet", "a laptop and a phone are enough");
  test.setTimeout(600_000);
  await withGraphics(page);
  // The clock is held: what differs between two pictures is the scroll's doing.
  await page.addInitScript(() => Object.assign(window, { rupaHeld: true }));
  await page.goto("/frame/liquid-glass");
  await ready(page);
  await expect(page.locator("[data-scene] canvas")).toBeAttached({ timeout: 180_000 });
  await page.addStyleTag({ content: "body * { visibility: hidden !important } [data-scene] canvas { visibility: visible !important }" });
  const { width, height } = page.viewportSize()!;
  const from = Math.round(height * 0.4);
  /** One piece of the page, wherever the scroll has put it. */
  const piece = async (scrolled: number) => {
    await scrollTo(page, scrolled);
    for (const at of [3, 3]) {
      await page.evaluate((t) => (window as unknown as { rupaClock: { seek(t: number): void } }).rupaClock.seek(t), at);
      await settle(page);
    }
    return raw(await page.screenshot({ clip: { x: 0, y: from - scrolled, width, height: Math.round(height * 0.3) } }));
  };
  const first = await piece(0);
  // Among them both sides of a step of the canvas, which is moved by an eighth of the window.
  for (const scrolled of [39, Math.round(height / 8), Math.round(height / 4) + 7, from]) {
    expect(apart(first, await piece(scrolled)), `scrolled by ${scrolled} px`).toBeLessThan(0.001);
  }
  // Safari's bar comes in: the window is lower by it, and the page as tall as before.
  await page.evaluate((lower) => Object.defineProperty(window, "innerHeight", { configurable: true, get: () => lower }), height - 84);
  expect(apart(first, await piece(39)), "with the browser's bar in").toBeLessThan(0.001);
});

// The preview is a loop of eight seconds (theme.ts): what moves by itself has to come round in it.
test("comes round in the loop its preview is recorded in", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "once");
  test.setTimeout(600_000);
  await withGraphics(page);
  await page.addInitScript(() => Object.assign(window, { rupaHeld: true }));
  await page.goto("/frame/liquid-glass");
  await ready(page);
  await expect(page.locator("[data-scene] canvas")).toBeAttached({ timeout: 180_000 });
  await expect(page.locator("[data-page='landing'] .drop-body")).toHaveAttribute("data-lens", "", { timeout: 180_000 });
  const at = async (seconds: number) => {
    for (const time of [seconds, seconds]) {
      await page.evaluate((t) => (window as unknown as { rupaClock: { seek(t: number): void } }).rupaClock.seek(t), time);
      await settle(page);
    }
    return raw(await page.screenshot());
  };
  // The first take after the page began is not the loop's: the panes are still being laid.
  await at(0);
  await page.waitForTimeout(1500);
  const [first, last] = [await at(0), await at(8)];
  // As the recorder judges it: a point has jumped where a channel is more than 12 steps off.
  const jumped = (one: Buffer, two: Buffer) => {
    let count = 0;
    for (let i = 0; i < one.length; i += 3) if (Math.max(Math.abs(one[i] - two[i]), Math.abs(one[i + 1] - two[i + 1]), Math.abs(one[i + 2] - two[i + 2])) > 12) count++;
    return count / (one.length / 3);
  };
  expect(jumped(first, last), "from the loop's end to its start").toBeLessThan(0.001);
  // A pane moved and put back between two takes is drawn again, at the same moment of the loop.
  const moment = await at(3);
  for (const by of ["4px", ""]) {
    await page.locator("[data-page='landing'] .drop-body").evaluate((pane, by) => (pane.style.translate = by), by);
    await settle(page);
  }
  expect(jumped(moment, await raw(await page.screenshot())), "after a pane was written to").toBeLessThan(0.001);
});

test.describe("Liquid Glass's bar", () => {
  const bar = (page: Page) => page.locator("[data-page='landing'] .bar");
  const places = (page: Page) => bar(page).locator(".places");
  const current = (page: Page) => places(page).locator("[aria-current]");
  const scrolledHeight = (page: Page) => (page.viewportSize()!.width < 600 ? 56 : 64);
  const open = async (page: Page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/frame/liquid-glass?settled");
    await ready(page);
  };
  const box = async (page: Page) => (await bar(page).boundingBox())!;

  test("stays at the top, lower once the page is scrolled, and open again at the top", async ({ page }) => {
    await open(page);
    const whole = await box(page);
    expect(whole.y).toBe(0);
    for (const y of [300, 1500]) {
      await scrollTo(page, y);
      await expect.poll(async () => (await box(page)).height).toBeLessThanOrEqual(scrolledHeight(page));
      expect((await box(page)).y).toBe(0);
    }
    await scrollTo(page, 0);
    await expect.poll(async () => (await box(page)).height).toBe(whole.height);
  });

  test("marks the part in view, and brings a link's part to rest below itself", async ({ page }) => {
    await open(page);
    await expect(current(page)).toHaveText("Listening");
    for (const [name, id] of [["Library", "library"], ["Queue", "queue"]]) {
      await places(page).getByRole("link", { name }).click();
      await expect(current(page)).toHaveText(name);
      // At rest below the bar, not under it: at the window's head, or as near as the page's end lets it.
      const top = () => page.locator(`#${id}`).evaluate((part) => Math.round(part.getBoundingClientRect().top));
      await expect.poll(top).toBeGreaterThanOrEqual(Math.floor((await box(page)).height) - 1);
      await expect.poll(async () => (await top()) <= 80 || (await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2))).toBe(true);
    }
    // The page scrolled by hand moves the mark as a link does.
    await scrollTo(page, 0);
    await expect(current(page)).toHaveText("Listening");
    await page.locator("#library").evaluate((part) => part.scrollIntoView({ behavior: "instant" }));
    await expect(current(page)).toHaveText("Library");
    // On a window so tall that the last part never reaches its middle, that part still has the mark.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 1800 });
    await scrollTo(page, 0);
    await expect(current(page)).toHaveText("Listening");
    await scrollTo(page, 100_000);
    await expect(current(page)).toHaveText("Library");
  });

  test("reads at 4.5:1 over white passing under it", async ({ page }) => {
    await open(page);
    await scrollTo(page, 300);
    await expect(bar(page)).toHaveAttribute("data-scrolled", "");
    await page.evaluate(() => {
      // In the page's own stack, under the bar.
      const white = document.querySelector("[data-page='landing'] .page")!.appendChild(document.createElement("div"));
      white.style.cssText = "position:fixed;inset:0 0 auto;height:120px;background:#fff;z-index:2";
    });
    await settle(page);
    const linear = (byte: number) => (byte / 255 <= 0.04045 ? byte / 255 / 12.92 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
    const light = async (x: number, y: number) => {
      const [red, green, blue] = await raw(await page.screenshot({ clip: { x, y, width: 1, height: 1 } }));
      return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
    };
    const ink = 0.92; // the near-white of the palette's ink
    // Beside each word, on the glass and on the drop of choice.
    for (const item of await bar(page).locator(".brand, .place").all()) {
      const { x, y, height } = (await item.boundingBox())!;
      const behind = await light(Math.round(x) + 5, Math.round(y + height / 2));
      expect((ink + 0.05) / (behind + 0.05), (await item.textContent())!).toBeGreaterThan(4.5);
    }
  });

  test("keeps to one line on the narrowest phone and on one lying on its side", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "a phone's sizes");
    for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(size);
      await open(page);
      const items = await bar(page).locator(".brand, .place").all();
      const boxes = await Promise.all(items.map(async (item) => (await item.boundingBox())!));
      const middles = boxes.map(({ y, height }) => y + height / 2);
      expect(Math.max(...middles) - Math.min(...middles), `${size.width} px`).toBeLessThan(2);
      expect(Math.max(...boxes.map(({ x, width }) => x + width))).toBeLessThanOrEqual(size.width);
      await scrollTo(page, 500);
      await expect.poll(async () => (await box(page)).height).toBeLessThanOrEqual(size.height < 500 ? 48 : 56);
    }
  });

  test("is drawn by the styles, so that nothing of it trails the scroll", async ({ page }, info) => {
    test.skip(info.project.name !== "laptop", "once");
    test.setTimeout(300_000);
    await withGraphics(page);
    await page.goto("/frame/liquid-glass");
    await ready(page);
    // The scene takes the drop's glass for its own, and leaves the bar's alone.
    await expect(page.locator("[data-page='landing'] .drop-body")).toHaveAttribute("data-lens", "", { timeout: 180_000 });
    await expect(page.locator("[data-page='landing'] .bar [data-lens]")).toHaveCount(0);
  });
});
