// Object Stage's story: a screen's words never stand over the picture of another station.
// The scene runs, in a small window because it is drawn in software, and the clock is held.
import { expect, test, type Page } from "@playwright/test";
import { withGraphics } from "./frame-page";

async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await withGraphics(page);
  await page.addInitScript(() => void (window.rupaHeld = true));
  await page.goto("/frame/object-stage");
  await page.waitForFunction(() => window.rupaClock, undefined, { timeout: 90_000 });
  let seconds = 0;
  const seek = (by: number) => page.evaluate((to) => window.rupaClock!.seek(to), (seconds += by));
  return {
    seek,
    scroll: (top: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top),
    /** Long enough for the camera to arrive and the words to fade: the scene takes a tenth of a second a drawing at most. */
    settle: async () => {
      for (let drawing = 0; drawing < 10; drawing++) await seek(0.1);
      await seek(1);
    },
  };
}

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "laptop", "the window is set by the test");
  test.slow();
});

test("holds the words back until the camera is at their station", async ({ page }) => {
  const { seek, scroll, settle } = await open(page, 480, 640);
  const name = page.getByRole("heading", { level: 1 });
  const last = page.locator("[data-story] > section").last().locator("> *").first();

  await seek(0);
  await expect(name).toHaveCSS("opacity", "1");

  await scroll(4 * 640);
  await settle();
  await expect(name).toHaveCSS("opacity", "0");
  await expect(last).toHaveCSS("opacity", "1");

  // Back to the top at once: the camera is still far off, and the name waits for it.
  await scroll(0);
  await seek(0.1);
  await expect(name).toHaveCSS("opacity", "0");
  await settle();
  await expect(name).toHaveCSS("opacity", "1");
});

// The recorder of the tour holds the clock too: what it drew must stay until it draws again.
test("keeps the words as the clock drew them when the story leaves the view", async ({ page }) => {
  const { seek, scroll } = await open(page, 480, 640);
  await seek(0);
  await scroll(8 * 640);
  await page.waitForTimeout(500); // the frame sees the story gone and rests the scene
  await expect(page.locator("[data-story] > section").nth(1)).toHaveAttribute("data-away", "");
});

test("keeps a first screen taller than the window readable to its end", async ({ page }) => {
  // Lower than any phone lies, so that the screen runs past it however its words draw together.
  const { seek, scroll, settle } = await open(page, 640, 220);
  const first = page.locator("[data-story] > section").first();
  const beyond = await first.evaluate((screen) => screen.getBoundingClientRect().height - window.innerHeight);
  expect(beyond).toBeGreaterThan(100);

  await seek(0);
  await scroll(beyond);
  await settle();
  await expect(first.locator("form")).toBeInViewport();
  await expect(first.locator("> .say")).toHaveCSS("opacity", "1");
});

// The words stand before the scene (PRD, The theme): nothing cuts a letter of the name.
test("keeps the name whole where the scene runs", async ({ page }) => {
  const { seek } = await open(page, 480, 640);
  await seek(0);
  const name = page.getByRole("heading", { level: 1 });
  await expect(name).toHaveCSS("clip-path", "none");
  await expect(name).toHaveCSS("mask-image", "none");
});

// Under reduced motion the scene draws only when something changes, and a drag is a change.
test("turns the lamp for a drag where less motion is asked for", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 480, height: 640 });
  await withGraphics(page);
  await page.goto("/frame/object-stage");
  const canvas = page.locator("[data-scene] canvas");
  await canvas.waitFor({ timeout: 90_000 });
  const drawn = async () => (await canvas.screenshot({ timeout: 60_000 })).toString("base64");
  const before = await drawn();

  await page.mouse.move(420, 150);
  await page.mouse.down();
  await page.mouse.move(300, 150);
  await page.mouse.up();
  await expect.poll(drawn, { timeout: 60_000 }).not.toBe(before);
});
