// Every way back from a theme leaves the gallery whole, and a theme to be entered again. On 26
// December it did not: after a link inside a theme had been followed, the dock's arrow took that
// step of the frame's history instead of the page's, and left the canvas over the theme, with
// nothing to hear a press.
import { expect, test, type Page } from "@playwright/test";
import { frontBox, openCanvas, report, SLOW, still } from "./gallery-page";

/** The first of the gallery, in front as it opens. */
const THEME = "sample-aurora";
const address = new RegExp(`/themes/${THEME}($|\\?)`);

async function enter(page: Page) {
  await still(page);
  // An open sheet would take the press for itself.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
}

async function arrive(page: Page) {
  await expect(page).toHaveURL(address, SLOW);
  await expect(page.frameLocator(".theme-page iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await expect(page.getByTestId("cover")).toBeHidden(SLOW);
}

/** The gallery, with all that stands in it, and the canvas in the hand. */
async function whole(page: Page) {
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".room[data-cover]")).toHaveCount(0, SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  await expect(page.locator(".navbar")).not.toHaveAttribute("inert", /.*/);
  await expect(page.locator(".foot")).toHaveCSS("opacity", "1");
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
}

/** As a visitor reads a theme: a link of its own, then an entry of its guide's contents. */
async function follow(page: Page) {
  const theme = page.frameLocator(".theme-page iframe");
  await theme.locator("a[href^='#']:visible").first().click();
  await page.getByRole("button", { name: "Components" }).click();
  const entry = theme.locator(".guide-contents-group[data-current] a").nth(1);
  await expect(entry).toBeVisible(SLOW);
  await entry.click();
  await expect.poll(() => theme.locator("html").evaluate(() => location.hash)).toMatch(/^#guide-/);
}

const WAYS = {
  "the dock's arrow": (page: Page) => page.getByRole("link", { name: "Back to the gallery" }).click(),
  "the key Escape": (page: Page) => page.keyboard.press("Escape"),
  "one press of the browser's button": (page: Page) => page.evaluate(() => history.back()),
};

test.describe.configure({ timeout: 180_000 });

for (const [name, way] of Object.entries(WAYS)) {
  test(`comes back whole by ${name} after links inside the theme were followed`, async ({ page }) => {
    await openCanvas(page);
    await enter(page);
    await arrive(page);
    await follow(page);
    await way(page);
    await whole(page);
    // And in again, to the same theme.
    await enter(page);
    await arrive(page);
  });
}

// Whatever else should ever add to the history: the way back does not end half done.
test("comes back whole though the theme's frame added to the history by itself", async ({ page }) => {
  await openCanvas(page);
  await enter(page);
  await arrive(page);
  await page.frameLocator(".theme-page iframe").locator("html").evaluate(() => history.pushState(null, "", "#elsewhere"));
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await whole(page);
  await enter(page);
  await arrive(page);
});

/** A theme's page that takes its time to come, and the camera already on its way to it. */
async function onTheWay(page: Page) {
  await openCanvas(page);
  await page.route(new RegExp(`/themes/${THEME}\\?_rsc=`), async (route) => {
    await new Promise((done) => setTimeout(done, 4000));
    await route.continue();
  });
  await enter(page);
  await expect(page.locator(".room[data-cover]")).toBeAttached(SLOW);
}

test("stays in the gallery when Escape turns back before the theme's page has come", async ({ page }) => {
  await onTheWay(page);
  await page.keyboard.press("Escape");
  // Longer than the page takes.
  await page.waitForTimeout(6000);
  await whole(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await enter(page);
  await arrive(page);
});

test("takes the next press when the browser turned back before the theme's page had come", async ({ page }) => {
  await openCanvas(page);
  // An entry of the gallery's own behind this one, so that going back stays in the gallery.
  await page.evaluate(() => history.pushState(history.state, "", "/"));
  await page.route(new RegExp(`/themes/${THEME}\\?_rsc=`), async (route) => {
    await new Promise((done) => setTimeout(done, 4000));
    await route.continue();
  });
  await enter(page);
  await expect(page.locator(".room[data-cover]")).toBeAttached(SLOW);
  await page.evaluate(() => history.back());
  await page.waitForTimeout(6000);
  await whole(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await enter(page);
  await arrive(page);
});

// A phone may take the gallery's picture away while a theme's own is drawn. The grid stands then.
test("comes back to a grid that takes presses when the gallery's picture was lost under a theme", async ({ page }) => {
  await openCanvas(page);
  await enter(page);
  await arrive(page);
  await page.locator(".room canvas").evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator(".room canvas")).toHaveCount(0, SLOW);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await expect(page.locator(".foot")).toHaveCSS("opacity", "1");
  await expect(page.locator(".navbar")).not.toHaveAttribute("inert", /.*/);
  await page.locator(`.themes a[data-slug="${THEME}"]`).click();
  await arrive(page);
});
