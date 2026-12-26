// The gallery is built for 100 themes (PRD, NFR-03). These run on every build of the tests,
// and in CI once more on one with RUPA_SAMPLES=100: the same limits hold on both, so what
// the gallery holds depends on the window and not on the number of themes.
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { many } from "../fixtures/samples/many.mts";
import samples from "../fixtures/samples/samples.json" with { type: "json" };
import { collect, openBar, openCanvas, panels, report, SLOW, still } from "./gallery-page";

const asked = Number(process.env.RUPA_SAMPLES) || samples.length;
const COUNT = themes.length + many(samples, asked).length;

/** Videos: as many as play and as many again (ARCHITECTURE, Videos). Textures: those, and a
    still for each slab the view is near. */
function limits(page: Page) {
  const { width } = page.viewportSize()!;
  if (width >= 1024) return { videos: 12, textures: 40 };
  return width >= 768 ? { videos: 6, textures: 32 } : { videos: 2, textures: 22 };
}

// A hundred themes drawn in software are slow to walk past.
test.describe.configure({ timeout: 300_000 });

async function holds(page: Page) {
  const { held, slabs } = await report(page);
  const most = limits(page);
  // And more videos only where more themes are in view, for a slab in view never goes back to
  // its still (docs/ARCHITECTURE.md, Videos): a tall tablet has nine before it.
  const videos = Math.max(most.videos, new Set(slabs.map((slab) => slab.slug)).size);
  expect(held.videos).toBeLessThanOrEqual(videos);
  expect(held.textures).toBeLessThanOrEqual(most.textures);
  expect(await page.locator(".room video").count()).toBeLessThanOrEqual(videos);
  // Nobody meets the same theme beside itself: none stands twice in one view.
  const shown = slabs.filter((slab) => !slab.ghost).map((slab) => slab.slug);
  expect(new Set(shown).size).toBe(shown.length);
}

test("holds only what is near, past however many themes a visitor has gone", async ({ page }) => {
  const errors = await openCanvas(page);
  const passed = new Set<string>();
  for (let step = 1; step <= 14; step++) {
    await page.evaluate((step) => window.__rupaCanvas!.setPlace({ column: step * 3, row: step * 2 }), step);
    await still(page);
    // What is asked for is held a moment later, and what is left behind let go of.
    await expect.poll(async () => (await report(page)).playing.length, SLOW).toBeGreaterThan(0);
    await holds(page);
    for (const { slug } of (await report(page)).slabs) passed.add(slug);
  }
  // Every theme of a small gallery, and well past a window's worth of a large one.
  expect(passed.size).toBeGreaterThanOrEqual(Math.min(COUNT, 30));
  expect(errors).toEqual([]);
});

test("holds no more under a filter that half the themes match", async ({ page }) => {
  const errors = await openCanvas(page, { address: "/?tone=dark" });
  await expect.poll(async () => (await report(page)).matches?.length ?? 0, SLOW).toBeGreaterThan(1);
  await still(page);
  await expect.poll(async () => (await report(page)).playing.length).toBeGreaterThan(0);
  await holds(page);
  expect(errors).toEqual([]);
});

// What is shown is the same list in both arrangements; the grid draws it at once.
test("searches, filters, and picks among all of them", async ({ page }) => {
  const errors = collect(page);
  await page.addInitScript(() => localStorage.setItem("rupa.arrangement", "grid"));
  await page.goto("/");
  await expect(panels(page)).toHaveCount(COUNT);
  const name = await panels(page).last().locator(".panel-name").textContent();
  await openBar(page);
  const search = page.getByRole("searchbox", { name: "Search themes" });
  await search.fill(name!);
  await expect(panels(page)).toHaveCount(1);
  await search.fill("");
  await expect(panels(page)).toHaveCount(COUNT);
  await openBar(page);
  await page.getByRole("button", { name: "Pick for me" }).click();
  await expect(page.locator("li[data-picked] > a")).toBeFocused();
  await page.goto("/?tone=dark");
  await expect.poll(() => panels(page).count(), SLOW).toBeLessThan(COUNT);
  expect(await panels(page).count()).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});

test("keeps the grid to the same limits, scrolled to its end", async ({ page }) => {
  const errors = collect(page);
  await page.addInitScript(() => localStorage.setItem("rupa.arrangement", "grid"));
  await page.goto("/");
  await expect(panels(page)).toHaveCount(COUNT);
  const videos = page.locator(".themes video");
  await expect(videos.first()).toBeAttached({ timeout: 30_000 });
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let step = 1; step <= 12; step++) {
    await page.evaluate((top) => window.scrollTo(0, top), (height * step) / 12);
    await page.waitForTimeout(400);
    // More than that only where more panels are in view: none of them goes back to its still.
    const { held, inView } = await videos.evaluateAll((all) => ({
      held: all.length,
      inView: all.map((video) => video.getBoundingClientRect()).filter((box) => box.bottom > 0 && box.top < innerHeight).length,
    }));
    expect(held).toBeLessThanOrEqual(Math.max(limits(page).videos, inView));
  }
  // What is in view plays: it has not fallen back to its still.
  await expect.poll(() => videos.evaluateAll((all) => (all as HTMLVideoElement[]).some((video) => !video.paused))).toBe(true);
  expect(errors).toEqual([]);
});
