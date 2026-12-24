// The measuring run of the gallery (/?measure), on a host name that starts with `staging-`.
// This browser draws in software, so each row is held very short: that the run goes through
// and leaves the gallery as it was is what is tested, never a figure.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openCanvas, report, SLOW } from "./gallery-page";

const staging = "http://staging-rupa.localhost:3100";
const QUICK = { settle: 0, settleFrames: 1, length: 0, lengthFrames: 2, watch: 500 };

// A dense screen, so that there are coarser pixel ratios to try; a small one, so that a
// browser drawing in software gets through the rows in good time.
test.use({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 });
test.describe.configure({ timeout: 400_000 });
test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "a phone is what it is for, and each run is slow to draw"));

const panel = (page: Page) => page.locator("[data-measure]");
const button = (page: Page, name: string) => panel(page).getByRole("button", { name });

async function open(page: Page, pace: Partial<typeof QUICK> = {}) {
  await page.addInitScript((given) => void (window.rupaMeasure = given), { ...QUICK, ...pace });
  return openCanvas(page, { address: `${staging}/?measure` });
}

const results = (page: Page) => expect(button(page, "Copy results")).toBeVisible({ timeout: 360_000 });

async function copied(page: Page) {
  await button(page, "Copy results").click();
  await expect(panel(page)).toContainText("Copied.");
  return page.evaluate(() => navigator.clipboard.readText());
}

/** A graphics card with a timer, made up, as software has none: every time it gives is 4.2 ms.
    What is made and dropped of its queries is counted. */
const withTimer = (page: Page) =>
  page.addInitScript(() => {
    // The made-up timer answers in shapes of its own, which the browser's types have no room for.
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...given: never[]) => unknown>;
    const { getExtension, getParameter } = gl;
    const queries = { made: 0, deleted: 0 };
    Object.assign(window, { queries });
    gl.getExtension = function (this: unknown, name: string) {
      return name === "EXT_disjoint_timer_query_webgl2" ? { TIME_ELAPSED_EXT: 0x88bf, GPU_DISJOINT_EXT: 0x8fbb } : getExtension.call(this, name as never);
    };
    gl.getParameter = function (this: unknown, name: number) {
      return name === 0x8fbb ? false : getParameter.call(this, name as never);
    };
    gl.createQuery = () => ({ id: queries.made++ });
    gl.beginQuery = gl.endQuery = () => {};
    gl.deleteQuery = () => void queries.deleted++;
    gl.getQueryParameter = (_: unknown, name: number) => (name === 0x8867 ? true : 4_200_000);
  });

/** Whether nothing of the run's wrapping is left around the browser's own methods. */
const untouched = (page: Page) =>
  page.evaluate(() =>
    [WebGL2RenderingContext.prototype.texImage2D, WebGL2RenderingContext.prototype.drawElements, HTMLMediaElement.prototype.play].every((method) => method.toString().includes("[native code]")),
  );

test("runs through every row, copies them as text, and leaves the gallery as it was", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await withTimer(page);
  const errors = await open(page);
  await results(page);

  for (const row of ["At rest, as shipped (drifting)", "Videos play, pictures not uploaded", "Canvas draws nothing", "Drawn 4 times a frame", "Pixel ratio 1", "Gliding, as shipped, again"]) {
    await expect(panel(page).getByRole("rowheader", { name: row, exact: true })).toBeVisible();
  }
  await expect(panel(page).getByRole("row").filter({ hasText: "not measured" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include("[data-measure]").analyze()).violations).toEqual([]);
  expect(await panel(page).locator("dialog").evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBeLessThanOrEqual(0);

  const text = await copied(page);
  for (const part of ["Rupa gallery measure:", "ONCE", "Judge's step", "WebGL 2 drawn by a graphics card:", "DEVICE", "WHAT A VISITOR GETS", "after the page began to arrive", "WHAT COSTS WHAT", "NOTES"]) {
    expect(text).toContain(part);
  }
  expect(text).not.toMatch(/undefined|NaN|\[object/);
  // Two switches whose effect no slow machine can blur: the size of what is drawn, and nothing drawn.
  const line = (row: string) => text.split("\n").find((one) => one.startsWith(`${row} | `))!;
  expect(line("At rest, as shipped (drifting)")).toContain("canvas 640x1136");
  expect(line("Pixel ratio 1")).toContain("canvas 320x568");
  expect(line("Canvas draws nothing")).toContain("drawn 0/s");
  // The card's time is read where there is a timer, and no query is left with the card.
  expect(line("At rest, as shipped (drifting)")).toContain("card 4.2 / 4.2 ms");
  const queries = await page.evaluate(() => (window as unknown as { queries: { made: number; deleted: number } }).queries);
  expect(queries.made).toBeGreaterThan(0);
  expect(queries.deleted).toBe(queries.made);

  // As it was: the step, the videos, the ratio, and the browser's own methods.
  await expect.poll(async () => (await report(page)).playing.length, SLOW).toBe(1);
  expect(await report(page)).toMatchObject({ quality: 0, paused: false, asleep: false });
  expect(await page.locator(".room canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBe(640);
  expect(await untouched(page)).toBe(true);
  expect(errors).toEqual([]);
});

test("says where the browser refuses to play, and measures the rows that need no video", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("no press yet", "NotAllowedError"));
  });
  await open(page);
  await results(page);
  await expect(panel(page)).toContainText("The browser refused to play the videos without a press");
  await expect(panel(page).getByRole("row").filter({ hasText: "not measured: no video plays" })).toHaveCount(4);
  await expect(panel(page).getByRole("rowheader", { name: "Without the mist" })).toBeVisible();
});

test("says that a hidden tab spoiled the run, leaves no trace of it, and starts again", async ({ page }) => {
  await open(page, { watch: 60_000 });
  await expect(panel(page)).toContainText("Watching the gallery", SLOW);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(panel(page)).toContainText("The tab was hidden, or not in front.");
  await expect(panel(page).getByRole("table")).toHaveCount(0);
  expect(await untouched(page)).toBe(true);

  await button(page, "Start again").click();
  await expect(panel(page)).toContainText("Watching the gallery", SLOW);
});

test("says why there is nothing to measure where the gallery shows the grid", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rupa.arrangement", "grid"));
  await page.goto(`${staging}/?measure`);
  await expect(panel(page)).toContainText("Nothing to measure", SLOW);
  await expect(panel(page)).toContainText("The gallery shows the grid here");
});

test("is nowhere but on a staging address that asks for it, and a visit loads none of it", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) scripts.push(response.text().catch(() => ""));
  });
  for (const address of ["/?measure", `${staging}/`]) {
    await openCanvas(page, { address });
    await expect(page.locator(".gallery[data-ready]")).toBeAttached(SLOW);
    await expect(panel(page), address).toHaveCount(0);
    expect(await page.evaluate(() => "__rupaBench" in window), address).toBe(false);
    expect((await Promise.all(scripts.splice(0))).join(), address).not.toContain("Measuring the gallery");
  }
  // The same words are what the run's own script carries.
  await openCanvas(page, { address: `${staging}/?measure` });
  await expect(panel(page)).toContainText("Measuring the gallery");
  expect((await Promise.all(scripts)).join()).toContain("Measuring the gallery");
});
