// Kinetic Type on every screen (PRD, FR-13): its page and its guide's specimens, at each width,
// lying down, and at twice the size.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

const SIZES: [width: number, height: number, name: string][] = [
  [320, 568, "a small phone"],
  [360, 800, "a phone"],
  [390, 844, "a phone"],
  [428, 926, "a large phone"],
  [600, 960, "a small tablet"],
  [768, 1024, "a tablet"],
  [820, 1180, "a tablet"],
  [1024, 768, "a small laptop"],
  [1280, 720, "a laptop"],
  [1366, 768, "a laptop"],
  [1536, 695, "a laptop"],
  [1920, 1080, "a large screen"],
  [2560, 1440, "a very large screen"],
  [844, 390, "a phone lying down"],
  [926, 428, "a large phone lying down"],
  [640, 360, "1280x720 at twice the size"],
  [768, 348, "1536x695 at twice the size"],
];

const ROOTS = ".poster, .story, #guide .room-stage, #guide .room-states";

/** What is cut, too small to read, or too small to press. */
const faults = (page: Page) =>
  page.evaluate((roots) => {
    const found: string[] = [];
    const name = (one: Element) => `${one.tagName.toLowerCase()}.${one.getAttribute("class") ?? ""} "${(one.textContent ?? "").trim().slice(0, 30)}"`;
    const seen = (one: Element) => one.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }) && !one.closest(".sr, .letters, svg, [data-gone]");
    for (const root of document.querySelectorAll(roots)) {
      const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        const holder = text.parentElement!;
        if (!text.textContent!.trim() || !seen(holder)) continue;
        if (parseFloat(getComputedStyle(holder).fontSize) < 14) found.push(`small: ${name(holder)} ${getComputedStyle(holder).fontSize}`);
        // A line that runs along the foot is meant to leave the window.
        if (holder.closest(".run")) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) {
          if (rect.left < -1 || rect.right > innerWidth + 1) found.push(`out of the window: ${name(holder)} ${rect.left.toFixed()}..${rect.right.toFixed()}`);
          for (let up: Element | null = holder; up && up !== document.body; up = up.parentElement) {
            const style = getComputedStyle(up);
            if (!/hidden|clip/.test(style.overflowX + style.overflowY)) continue;
            const box = up.getBoundingClientRect();
            if (rect.left < box.left - 1 || rect.right > box.right + 1) found.push(`cut by ${name(up).slice(0, 40)}: ${name(holder)}`);
          }
        }
      }
      for (const key of root.querySelectorAll('button, a[href], input:not([type="checkbox"], [type="radio"], [type="hidden"]), label.check, select, textarea, summary')) {
        if (key.closest("[inert]") || !seen(key)) continue;
        const { width, height } = key.getBoundingClientRect();
        if (width && height && (width < 43.5 || height < 43.5)) found.push(`small target: ${name(key)} ${width.toFixed()}x${height.toFixed()}`);
      }
    }
    return [...new Set(found)];
  }, ROOTS);

/**
 * Where the ink of a word lies against its box, in pixels past each side (negative: short of it),
 * with all else in its field out of sight.
 */
async function ink(page: Page, selector: string) {
  const word = page.locator(selector).first();
  await word.scrollIntoViewIfNeeded();
  // The face is measured half a letter a task: a slow machine takes its time.
  await expect.poll(() => word.evaluate((one) => (one.closest("[data-poster]") ?? one).hasAttribute("data-drawn")), { timeout: 20_000 }).toBe(true);
  const box = await word.evaluate((one) => {
    const rect = one.getBoundingClientRect();
    return { x: rect.left + scrollX, y: rect.top + scrollY, width: rect.width, height: rect.height };
  });
  const pad = 14;
  // Taken past the window's foot where the word goes on, without resizing it, which would move a
  // layout measured in the window's height.
  const browser = await page.context().newCDPSession(page);
  const { data: shot } = await browser.send("Page.captureScreenshot", { captureBeyondViewport: true, clip: { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2, scale: 1 } });
  await browser.detach();
  return page.evaluate(
    async ({ data, pad, width, height }) => {
      // Decoded here: the page may fetch no data: address.
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0))], { type: "image/png" }));
      const canvas = new OffscreenCanvas(image.width, image.height);
      const pen = canvas.getContext("2d")!;
      pen.drawImage(image, 0, 0);
      const { data: pixels } = pen.getImageData(0, 0, image.width, image.height);
      // The clip's corner lies outside the word's box: it is the field.
      const field = (pixels[0] << 16) | (pixels[1] << 8) | pixels[2];
      let left = image.width, right = 0, top = image.height, bottom = 0;
      for (let y = 0; y < image.height; y++)
        for (let x = 0; x < image.width; x++) {
          const i = (y * image.width + x) * 4;
          if (Math.max(Math.abs(pixels[i] - (field >> 16)), Math.abs(pixels[i + 1] - ((field >> 8) & 255)), Math.abs(pixels[i + 2] - (field & 255))) < 90) continue;
          left = Math.min(left, x);
          right = Math.max(right, x + 1);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + 1);
        }
      return { left: pad - left, right: right - pad - width, top: pad - top, bottom: bottom - pad - height, width, height };
    },
    { data: shot, pad, width: box.width, height: box.height },
  );
}

const ALONE = `.sheet > :not(.letters), .setting > :not(.line), .line > .sr, .line > .stand-in { visibility: hidden !important; }
.sheet::before, .sheet::after, .word::before, .word::after { display: none !important; }
.word { background: none !important; }`;

test.beforeEach(({ page }) => {
  test.skip(page.viewportSize()!.width !== 1440, "the sizes are set here");
});

for (const [width, height, name] of SIZES) {
  test(`${width}x${height}, ${name}: nothing cut, all legible and pressable, and the word whole`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // Held still, the settled state is what shows.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/frame/kinetic-type");
    await ready(page);
    const views = ["0", "1", "2"];
    for (const view of views) {
      if (view !== "0") await page.locator(`[data-poster] [data-view]:not([inert]) [data-to="${view}"]`).first().click();
      await expect(page.locator("[data-poster] [data-view]:not([data-off])")).toHaveCount(1);
      expect.soft(await faults(page), `view ${view}`).toEqual([]);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `view ${view}: sideways`).toBeLessThanOrEqual(0);
    }
    await page.addStyleTag({ content: ALONE });
    for (const view of views) {
      await page.evaluate((to) => (document.querySelector(`[data-poster] [data-view]:not([inert]) [data-to="${to}"]`) as HTMLElement).click(), view);
      await expect(page.locator("[data-poster] [data-view]:not([data-off])")).toHaveCount(1);
      const past = await ink(page, "[data-poster] [data-view]:not([inert]) > .word");
      const { width: wide, height: tall } = past;
      // Whole: nothing past the box. Filling: its ink reaches every side. A word that climbs is as
      // tall at each letter as the slope is where the letter begins, so its top may fall short.
      const climbs = (await page.locator("[data-poster] [data-view]:not([inert]) > .word").evaluate((one) => getComputedStyle(one).getPropertyValue("--word-climb").trim())) !== "";
      for (const [side, over, across] of [["left", past.left, wide], ["right", past.right, wide], ["top", past.top, tall], ["bottom", past.bottom, tall]] as const) {
        const room = Math.max(4, 0.03 * across);
        expect.soft(over, `view ${view}: the word reaches past its ${side} edge by ${over.toFixed(1)} px`).toBeLessThanOrEqual(room);
        const short = climbs && side === "top" ? 0.15 * tall : room;
        expect.soft(over, `view ${view}: the word stops ${(-over).toFixed(1)} px short of its ${side} edge`).toBeGreaterThanOrEqual(-short);
      }
    }
    await page.goto("/frame/kinetic-type/docs");
    await ready(page);
    expect.soft(await faults(page), "the guide").toEqual([]);
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "the docs: sideways").toBeLessThanOrEqual(0);
  });
}
