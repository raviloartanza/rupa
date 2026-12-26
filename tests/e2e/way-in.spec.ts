// Into a theme and out of it (DESIGN.md, Into the theme): the theme's ground is the one thing
// between the panel and the living page. No preview is seen on a theme's page, and the page
// is already coming under the canvas while the camera is on its way.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { frontBox, openCanvas, report, SLOW, still } from "./gallery-page";

/** The first of the gallery: in front when it opens, and dark in its default look. */
const THEME = "sample-aurora";

/** A CSS colour as the screen has it. */
const painted = (page: Page, colour: string) =>
  page.evaluate((colour) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, colour);

const middle = async (page: Page) => {
  const { width, height } = page.viewportSize()!;
  const shot = await page.screenshot({ clip: { x: width / 2, y: height / 2, width: 1, height: 1 } });
  return [...(await sharp(shot).removeAlpha().raw().toBuffer())].slice(0, 3);
};

const apart = (one: number[], other: number[]) => Math.max(...one.map((value, i) => Math.abs(value - other[i])));

const opacityOfCanvas = (page: Page) =>
  page.evaluate(() => {
    let opacity = 1;
    for (let at = document.querySelector(".room canvas"); at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
    return opacity;
  });

/** The colour a theme's page holds under its frame. */
const groundOfPage = async (page: Page) =>
  painted(page, await page.locator(".cover, .theme-page").first().evaluate((element) => getComputedStyle(element).getPropertyValue("--theme-ground")));

// Small, as every frame is drawn in software.
test.use({ viewport: { width: 420, height: 640 }, deviceScaleFactor: 1 });

/** Presses the panel in front with the clock held, once the bar has drawn itself in: from
    here on time passes only as the test lets it, one frame drawn for each jump. */
async function pressHeld(page: Page) {
  // An open sheet would take the press for itself.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  await page.clock.runFor(16);
}

/** Jumps the held clock on, a frame drawn at the end of each jump, until the camera has come
    so far. */
async function flyTo(page: Page, inside: number, jump: number) {
  for (let i = 0; i < 20; i++) {
    const at = (await report(page)).inside;
    if (at >= inside) return at;
    await page.clock.fastForward(jump);
  }
  throw new Error(`The camera never came ${inside} of the way.`);
}

test("melts the panel into the ground of the look last chosen, whole by two thirds of the way", async ({ page }) => {
  test.slow();
  // A look of the visitor's own choosing: light, where the theme's own is dark.
  await page.addInitScript((theme) => localStorage.setItem(`rupa.look.${theme}`, "palette=rose"), THEME);
  await page.goto(`/themes/${THEME}`);
  const ground = await groundOfPage(page);
  await page.clock.install({ time: 0 });
  await openCanvas(page);
  await still(page);
  await pressHeld(page);

  await flyTo(page, 0.05, 120);
  expect(apart(await middle(page), ground)).toBeGreaterThan(24);

  const at = await flyTo(page, 0.72, 150);
  expect(at).toBeLessThan(1);
  // One colour, and it is the theme's: nothing of the picture is left in it.
  expect(apart(await middle(page), ground)).toBeLessThanOrEqual(2);

  // The theme's page stands under the canvas already, with its frame on the way.
  await expect(page).toHaveURL(new RegExp(`/themes/${THEME}($|\\?)`), SLOW);
  await expect(page.locator(".theme-page iframe")).toBeAttached(SLOW);
  expect((await report(page)).inside).toBeLessThan(1);
  await expect(page.locator(".theme-page video")).toHaveCount(0);

  // Once the window is that one colour there is nothing left to wait for: the canvas gives
  // way while the camera is still on its last stretch.
  let shown = { canvas: 1, inside: 0 };
  for (let i = 0; i < 20 && shown.canvas === 1; i++) {
    await page.clock.fastForward(40);
    shown = { canvas: await opacityOfCanvas(page), inside: (await report(page)).inside };
  }
  expect(shown.canvas).toBeLessThan(1);
  expect(shown.inside).toBeLessThan(1);

  await flyTo(page, 1, 600);
  await expect(page.locator(".theme-page video")).toHaveCount(0);
  await page.clock.resume();
  await expect.poll(async () => (await report(page)).asleep, SLOW).toBe(true);
  expect(await groundOfPage(page)).toEqual(ground);
});

test("turns back from half way in, and leaves no theme's page behind", async ({ page }) => {
  test.slow();
  await page.clock.install({ time: 0 });
  await openCanvas(page);
  await still(page);
  await pressHeld(page);
  await flyTo(page, 0.04, 100);
  await page.keyboard.press("Escape");
  for (let i = 0; i < 4; i++) await page.clock.fastForward(600);
  await page.clock.resume();
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".theme-page")).toHaveCount(0);
  await expect(page.locator(".foot")).toBeVisible();
});

// The same way in reverse: the camera sets out while the canvas is still coming back over the
// page, so that the window is not one bare colour for the length of both.
test("sets out on the way back as the canvas comes over the page", async ({ page }) => {
  test.slow();
  await page.clock.install({ time: 0 });
  await openCanvas(page);
  await still(page);
  await pressHeld(page);
  await flyTo(page, 0.4, 100);
  await expect(page).toHaveURL(new RegExp(`/themes/${THEME}($|\\?)`), SLOW);
  await flyTo(page, 1, 600);
  for (let i = 0; i < 20 && (await opacityOfCanvas(page)) > 0; i++) await page.clock.fastForward(100);
  expect(await opacityOfCanvas(page)).toBe(0);

  await page.keyboard.press("Escape");
  for (let i = 0; i < 4; i++) await page.clock.fastForward(40);
  expect(await opacityOfCanvas(page)).toBeLessThan(1);
  expect((await report(page)).inside).toBeLessThan(1);
});

test("opens a theme's address on its ground, with no preview", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(`**/frame/${THEME}*`, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(`/themes/${THEME}`, { waitUntil: "domcontentloaded" });
  const cover = page.getByTestId("cover");
  await expect(cover).toBeVisible();
  await expect(cover.locator("video, img")).toHaveCount(0);
  await expect(page.locator(".theme-page video")).toHaveCount(0);
  release();
  await expect(cover).toBeHidden({ timeout: 60_000 });
});

// Toy World's hero is sky from edge to edge, and the paper its `color-ground` is lies under
// the story: flown through paper, the window would go from blue to cream and back.
test("holds Toy World on its sky, in the look last chosen", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/frame/toy-world*", async (route) => {
    await held;
    await route.continue();
  });
  await page.addInitScript(() => localStorage.setItem("rupa.look.toy-world", "palette=lantern"));
  await page.goto("/themes/toy-world", { waitUntil: "domcontentloaded" });
  const cover = page.getByTestId("cover");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("rupa.ground.toy-world"))).toBe("oklch(0.34 0.08 305)");
  const under = await painted(page, await cover.evaluate((element) => getComputedStyle(element).backgroundColor));
  expect(under).toEqual(await painted(page, "oklch(0.34 0.08 305)"));
  release();
  const sky = page.frameLocator(".theme-page iframe").locator("html");
  await expect.poll(async () => painted(page, await sky.evaluate((html) => getComputedStyle(html).getPropertyValue("--toy-world-sky"))), { timeout: 60_000 }).toEqual(under);
});

/** Flown into the first theme, its page standing and its canvas gone from over it, the
    clock held. */
async function inside(page: Page) {
  await page.clock.install({ time: 0 });
  await openCanvas(page);
  await still(page);
  await pressHeld(page);
  await flyTo(page, 0.4, 100);
  await expect(page).toHaveURL(new RegExp(`/themes/${THEME}($|\\?)`), SLOW);
  await flyTo(page, 1, 600);
  for (let i = 0; i < 20 && (await opacityOfCanvas(page)) > 0; i++) await page.clock.fastForward(100);
  expect(await opacityOfCanvas(page)).toBe(0);
  await expect(page.getByTestId("cover")).toBeHidden(SLOW);
}

/** Whether the whole window is one colour. */
const bare = async (page: Page) => (await sharp(await page.screenshot({ animations: "allow" })).stats()).channels.slice(0, 3).every(({ max, min }) => max - min <= 4);

test("flies back by the browser's own button as by ours, the ground alone for no longer than 300 ms", async ({ page }) => {
  test.setTimeout(180_000);
  await inside(page);
  await page.evaluate(() => history.back());
  // The theme's page is held while the canvas comes over it, and the camera is already out.
  for (let i = 0; i < 4; i++) await page.clock.fastForward(40);
  await expect(page.locator(".theme-page iframe")).toHaveCount(1);
  expect(await opacityOfCanvas(page)).toBeGreaterThan(0);
  expect(await opacityOfCanvas(page)).toBeLessThan(1);
  expect((await report(page)).inside).toBeLessThan(1);

  let alone = 0;
  for (let time = 160; time < 800; time += 50) {
    if (await bare(page)) alone += 50;
    await page.clock.fastForward(50);
  }
  expect(alone).toBeLessThanOrEqual(300);

  await page.clock.resume();
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".theme-page")).toHaveCount(0);
});

test("stands in the gallery at once where the browser drew a transition of its own", async ({ page }) => {
  test.slow();
  // As for a swipe on an iPhone.
  await page.addInitScript(() => Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get: () => true }));
  await inside(page);
  await page.evaluate(() => history.back());
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await page.clock.fastForward(40);
  expect((await report(page)).inside).toBe(0);
  expect(await opacityOfCanvas(page)).toBe(1);
});
