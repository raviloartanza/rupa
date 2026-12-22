// How Rupa works, in three steps under the rail (PRD, FR-25), and the seam that sews
// them together as the page is scrolled (DESIGN.md, Effects).
import { expect, test, type Page } from "@playwright/test";

const steps = (page: Page) => page.getByRole("region", { name: "How it works" });
const drawings = (page: Page) => steps(page).locator(".step-drawing");
const sewn = (page: Page) =>
  drawings(page).evaluateAll((all) => all.map((drawing) => Number(getComputedStyle(drawing).getPropertyValue("--joined"))));
/** How much of the thread is stitched, as a share of all of it. */
const stitched = (page: Page) =>
  steps(page)
    .locator(".seam")
    .evaluate((seam) => {
      const length = seam.querySelector<SVGPathElement>(".seam-thread")!.getTotalLength();
      const dash = seam.querySelector<SVGPathElement>(".seam-reveal")!.style.strokeDasharray;
      return dash ? parseFloat(dash) / length : 1;
    });
const toFoot = (page: Page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

async function open(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

test("says how it works in three steps, in order, under the rail", async ({ page }) => {
  await open(page);
  const items = steps(page).getByRole("listitem");
  await expect(items.getByRole("heading", { level: 3 })).toHaveText(["Try it on", "Alter it", "Take the pattern"]);
  const rail = (await page.getByRole("list", { name: "Themes" }).boundingBox())!;
  expect((await steps(page).boundingBox())!.y).toBeGreaterThan(rail.y + rail.height - 1);
  for (const drawing of await drawings(page).locator("svg").all()) await expect(drawing).toHaveAttribute("aria-hidden", "true");
});

test("is sewn as the page is scrolled, and whole at its foot", async ({ page }) => {
  await open(page);
  await expect.poll(() => stitched(page)).toBeLessThan(0.1);
  expect((await sewn(page)).at(-1)).toBe(0);
  await drawings(page).first().evaluate((drawing) => drawing.scrollIntoView({ block: "center" }));
  await expect.poll(async () => (await sewn(page))[0]).toBeGreaterThan(0.3);
  expect((await sewn(page)).at(-1)).toBe(0);
  await toFoot(page);
  await expect.poll(() => sewn(page)).toEqual([1, 1, 1]);
  await expect.poll(() => stitched(page)).toBeCloseTo(1, 2);
  // And unsewn again on the way back up.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await sewn(page)).at(-1)).toBe(0);
});

test("lies whole, without a needle, under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  expect(await sewn(page)).toEqual([1, 1, 1]);
  expect(await stitched(page)).toBe(1);
  await expect(steps(page).locator(".seam-needle")).toBeHidden();
});

test("runs through the drawings on the laptop, and down the left edge below it", async ({ page }) => {
  await open(page);
  await toFoot(page);
  const thread = (await steps(page).locator(".seam-thread").boundingBox())!;
  const drawing = (await drawings(page).first().boundingBox())!;
  if (page.viewportSize()!.width < 1024) expect(thread.x + thread.width).toBeLessThan(drawing.x + 16);
  else expect(thread.width).toBeGreaterThan(200);
});

test("does not widen the page", async ({ page }) => {
  await open(page);
  await toFoot(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("raises no error after leaving the page and coming back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await page.getByRole("list", { name: "Themes" }).getByRole("link").first().click({ force: true });
  await page.waitForURL(/\/themes\//);
  await page.getByRole("link", { name: "Back to the rail" }).click();
  await page.waitForURL(/\/$/);
  await toFoot(page);
  await expect.poll(() => sewn(page)).toEqual([1, 1, 1]);
  expect(errors).toEqual([]);
});

test("keeps the thread clear of the words below the laptop", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "there it runs through the drawings");
  await open(page);
  const thread = (await steps(page).locator(".seam-thread").boundingBox())!;
  for (const words of await steps(page).locator(".step-words").all()) {
    expect((await words.boundingBox())!.x).toBeGreaterThan(thread.x + thread.width + 4);
  }
});
