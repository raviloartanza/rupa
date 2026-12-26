// Every theme on every screen (PRD, FR-13), the fixture first, so that a theme added later has it
// from the start: at each width, upright and lying, and at twice the size, the theme's page as a
// visitor opens it, with the dock over it.
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";

const SIZES: [width: number, height: number, name: string, touch?: "touch"][] = [
  [320, 568, "a small phone", "touch"],
  [360, 800, "a phone", "touch"],
  [390, 844, "a phone", "touch"],
  [428, 926, "a large phone", "touch"],
  [600, 960, "a small tablet", "touch"],
  [768, 1024, "a tablet", "touch"],
  [820, 1180, "a tablet", "touch"],
  [1180, 820, "a tablet lying down", "touch"],
  [1366, 1024, "a large tablet lying down", "touch"],
  [1024, 768, "a small laptop"],
  [1280, 720, "a laptop"],
  [1366, 768, "a laptop"],
  [1536, 695, "a laptop at 125%"],
  [1920, 1080, "a large screen"],
  [2560, 1440, "a very large screen"],
  [844, 390, "a phone lying down", "touch"],
  [926, 428, "a large phone lying down", "touch"],
  [640, 360, "1280x720 at twice the size"],
  [768, 348, "1536x695 at twice the size"],
];

/** Under this, a first screen cannot hold all it has and the dock: it is scrolled to. */
const LOW = 640;

/** What is cut, pushed out, too small to read or to press, or too long a line to read. */
const faults = () => {
  const found: string[] = [];
  const name = (one: Element) => `${one.tagName.toLowerCase()}.${one.getAttribute("class") ?? ""} "${(one.textContent ?? "").trim().slice(0, 30)}"`;
  const seen = (one: Element) => one.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }) && !one.closest(".sr, .letters, svg, [data-gone], [aria-hidden='true'], [inert], .run");
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let text = texts.nextNode(); text; text = texts.nextNode()) {
    const holder = text.parentElement!;
    const words = text.textContent!.trim();
    if (!words || !seen(holder)) continue;
    // What a row holds beside the window, and can be brought into it, is not cut.
    const slides = (() => {
      for (let up = holder.parentElement; up && up !== document.body; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowX)) return true;
      return false;
    })();
    const size = parseFloat(getComputedStyle(holder).fontSize);
    // A figure or a label of a few words may be 12 px; all that is read or acted on is 14.
    if (size < (words.split(/\s+/).length <= 3 ? 12 : 14)) found.push(`small: ${name(holder)} ${size}px`);
    const range = document.createRange();
    range.selectNodeContents(text);
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 0);
    for (const rect of rects) {
      if (slides) break;
      if (rect.left < -1 || rect.right > innerWidth + 1) found.push(`out of the window: ${name(holder)} ${rect.left.toFixed()}..${rect.right.toFixed()}`);
      for (let up: Element | null = holder; up && up !== document.body; up = up.parentElement) {
        const style = getComputedStyle(up);
        if (!/hidden|clip/.test(style.overflowX + style.overflowY)) continue;
        const box = up.getBoundingClientRect();
        if (rect.left < box.left - 1 || rect.right > box.right + 1) found.push(`cut by ${name(up).slice(0, 40)}: ${name(holder)}`);
      }
    }
    // A measure of reading: no line of a paragraph much past 75 characters.
    if (holder.matches("p") && rects.length) {
      const lines = new Set(rects.map((rect) => Math.round(rect.top))).size;
      if (words.length / lines > 80) found.push(`long line: ${name(holder)} ${Math.round(words.length / lines)} characters`);
    }
  }
  const mouse = matchMedia("(pointer: fine)").matches;
  for (const key of document.querySelectorAll('button, a[href], input:not([type="checkbox"], [type="radio"], [type="hidden"]), label.check, select, textarea, summary')) {
    // A link within a sentence is as tall as the sentence's line, and the guide's contents
    // stand closer to a mouse than to a finger.
    if (!seen(key) || (key.matches("a") && getComputedStyle(key).display === "inline") || (mouse && key.closest(".guide-contents"))) continue;
    const { width, height } = key.getBoundingClientRect();
    if (width && height && (width < 43.5 || height < 43.5)) found.push(`small target: ${name(key)} ${width.toFixed()}x${height.toFixed()}`);
  }
  return [...new Set(found)];
};

/** The controls of the first screen, wholly in the window, that the dock lies over. */
async function covered(page: Page) {
  const dock = (await page.locator(".dock .capsule").boundingBox())!;
  return page.frameLocator(".theme-page iframe").locator("body").evaluate((body, dock) => {
    const found: string[] = [];
    for (const key of body.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, summary, label")) {
      delete key.dataset.covered;
      if (key.closest("#guide, [inert], [aria-hidden='true'], [data-gone], .sr") || !key.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const box = key.getBoundingClientRect();
      // One that reaches past the foot of the window belongs to what is scrolled to.
      if (!box.width || box.top < 0 || box.bottom > innerHeight + 1 || box.left < 0 || box.right > innerWidth + 1) continue;
      const across = Math.min(box.right, dock.x + dock.width) - Math.max(box.left, dock.x);
      const down = Math.min(box.bottom, dock.y + dock.height) - Math.max(box.top, dock.y);
      if (across <= 1 || down <= 1) continue;
      key.dataset.covered = String(found.length);
      found.push(`${key.getAttribute("aria-label") ?? key.textContent!.trim().slice(0, 30)} (${across.toFixed()}x${down.toFixed()})`);
    }
    return found;
  }, dock);
}

/** Of the controls under the dock, those that no scroll brings clear of it, still to be seen. */
async function stuck(page: Page, found: string[]) {
  const dock = (await page.locator(".dock .capsule").boundingBox())!;
  const frame = page.frameLocator(".theme-page iframe");
  const left: string[] = [];
  for (const [at, name] of found.entries()) {
    const key = frame.locator(`[data-covered="${at}"]`);
    await key.evaluate((one, top) => scrollTo({ top: scrollY + one.getBoundingClientRect().bottom - top + 8, behavior: "instant" }), dock.y);
    await page.waitForTimeout(700);
    const clear = await key.evaluate((one, top) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && one.getBoundingClientRect().bottom <= top, dock.y);
    if (!clear) left.push(name);
    await key.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(700);
  }
  return left;
}

test.beforeEach(({}, info) => test.skip(info.project.name !== "laptop", "the sizes are set here"));

for (const [width, height, screen, touch] of SIZES) {
  test.describe(`${width}x${height}, ${screen}`, () => {
    test.use({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch });

    for (const { slug, name } of [fixture, ...themes]) {
      test(`${name}: nothing cut or pushed out, all legible and pressable, and nothing kept under the dock`, async ({ page }) => {
        test.slow();
        // Held still, the settled state is what shows.
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/themes/${slug}`);
        const frame = page.frameLocator(".theme-page iframe");
        await expect(frame.locator("html[data-ready]")).toBeAttached({ timeout: 90_000 });
        await expect(page.locator(".dock[data-placed]:not([data-moving])")).toBeAttached();
        await expect(page.locator(".cover")).toHaveCount(0, { timeout: 60_000 });

        const under = await covered(page);
        expect.soft(height < LOW ? await stuck(page, under) : under, height < LOW ? "never clear of the dock" : "under the dock at first sight").toEqual([]);
        expect.soft(await frame.locator("body").evaluate(faults), "in the theme").toEqual([]);
        expect.soft(await frame.locator("html").evaluate((root) => root.scrollWidth - innerWidth), "sideways").toBeLessThanOrEqual(0);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "the page sideways").toBeLessThanOrEqual(0);
      });
    }
  });
}
