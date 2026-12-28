// Every way back from a theme leaves the gallery whole, and a theme to be entered again. On 26
// December it did not: after a link inside a theme had been followed, the dock's arrow took that
// step of the frame's history instead of the page's, and left the canvas over the theme, with
// nothing to hear a press.
import { expect, test, type Page } from "@playwright/test";
import { frontBox, openBar, openCanvas, report, SLOW, still, up } from "./gallery-page";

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
  await expect(page.frameLocator(".carrier iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await up(page);
}

/** The gallery, with all that stands in it, and the canvas in the hand. */
async function whole(page: Page) {
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  await expect(page.locator(".navbar")).not.toHaveAttribute("inert", /.*/);
  await expect(page.locator(".foot")).toHaveCSS("opacity", "1");
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
}

/** As a visitor reads a theme: a link of its own, then an entry of its guide's contents. */
async function follow(page: Page) {
  const theme = page.frameLocator(".carrier iframe");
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
  await page.frameLocator(".carrier iframe").locator("html").evaluate(() => history.pushState(null, "", "#elsewhere"));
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
  await expect(page.locator(".carrier[data-state]")).toBeAttached(SLOW);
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
  await expect(page.locator(".carrier[data-state]")).toBeAttached(SLOW);
  await page.evaluate(() => history.back());
  await page.waitForTimeout(6000);
  await whole(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await enter(page);
  await arrive(page);
});

// On a slow line the flight lands before the theme's page has come: there is nothing left to
// turn then, and the way back is flown from the start.
for (const [by, turn] of [
  ["the key Escape", (page: Page) => page.keyboard.press("Escape")],
  ["the browser's button", (page: Page) => page.evaluate(() => history.back())],
] as const) {
  test(`comes back by ${by} pressed after the flight has landed, before the theme's page has come`, async ({ page }) => {
    await openCanvas(page);
    await page.evaluate(() => history.pushState(history.state, "", "/"));
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route(new RegExp(`/themes/${THEME}\\?_rsc=`), async (route) => {
      await held;
      await route.continue();
    });
    await enter(page);
    await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
    await turn(page);
    await whole(page);
    release();
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await enter(page);
    await arrive(page);
  });
}

// A slow device may land the flight before it has come to asking for the theme's frame, which
// it does two frames after the panel is lifted.
test("comes back by Escape pressed after a flight that landed before its frame was asked for", async ({ page }) => {
  await openCanvas(page);
  await page.route(new RegExp(`/themes/${THEME}\\?_rsc=`), () => {});
  await still(page);
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  const box = await frontBox(page);
  await page.evaluate(() => {
    // The frames of a slow device from here on.
    const waiting = new Map<number, number>();
    let last = 0;
    window.requestAnimationFrame = (run) => {
      waiting.set(++last, window.setTimeout(() => run(performance.now()), 900));
      return last;
    };
    window.cancelAnimationFrame = (id) => window.clearTimeout(waiting.get(id));
    new MutationObserver((_, watch) => {
      if (!document.querySelector('.carrier[data-state="full"]')) return;
      watch.disconnect();
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    }).observe(document.body, { subtree: true, attributes: true });
  });
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  await whole(page);
  // And the frame is not asked for afterwards, for nobody.
  await page.waitForTimeout(3000);
  await expect(page.locator(".carrier iframe")).toHaveCount(0);
});

// Forward to a theme and Back again, before its page has mounted: the gallery still stands, and
// takes back what set out from it. In the grid, where this is slow enough to happen.
test("comes back by the browser's Back pressed at once after its Forward", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await page.locator(`a[data-slug="${THEME}"]`).click();
  await arrive(page);
  await page.goBack();
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  await page.evaluate(() => {
    // Heard after the shell and the router: the earliest a second press can come.
    addEventListener("popstate", () => history.back(), { once: true });
    history.forward();
  });
  await page.waitForTimeout(3000);
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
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

// What is open in the navbar is shut as a theme is entered, however it is entered: the browser's
// Forward presses beside nothing, so nothing else would shut it over the growing page.
for (const [what, button] of [
  ["the menu of Mode", "Mode"],
  ['the pop-up of "How it works"', "How it works"],
] as const) {
  test(`shuts ${what} as Forward goes into a theme, and comes back with nothing open`, async ({ page }) => {
    await openCanvas(page);
    await enter(page);
    await arrive(page);
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await whole(page);
    await still(page);
    await openBar(page);
    await page.locator(".navbar").getByRole("button", { name: button, exact: true }).click();
    const open = page.locator(":popover-open, dialog[open]");
    await expect(open).toHaveCount(1);
    // How many frames had something open over the carrier.
    await page.evaluate(() => {
      const seen = window as unknown as { over: number };
      seen.over = 0;
      const look = () => {
        if (document.querySelector(".carrier[data-state]") && document.querySelector(":popover-open, dialog[open]")) seen.over++;
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
      history.forward();
    });
    await arrive(page);
    expect(await page.evaluate(() => (window as unknown as { over: number }).over)).toBe(0);
    await page.evaluate(() => history.back());
    await whole(page);
    await expect(open).toHaveCount(0);
  });
}
