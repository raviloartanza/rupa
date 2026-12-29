// Toy World's page, narrow, zoomed, and on the move: nothing covers the words, nothing is pushed off,
// and every toy comes and goes where the eye can follow.
import { expect, test, type Page } from "@playwright/test";
import { ready, withGraphics } from "./frame-page";
import { cardUnderBar, leavings, menuInRow, placeAsArticle, sideways, signsOverWords, states, turningKeys } from "./toy-world-checks";

async function open(page: Page, at = "") {
  await page.goto(`/frame/toy-world${at}`);
  await ready(page);
}
/** The theme's docs, where the guide's examples of its components are. */
const docs = (page: Page) => open(page, "/docs");

test.describe("on an upright phone", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "the phone's own layout"));

  test("has the turning keys in the two lower corners", async ({ page }) => {
    // The keys stand only where a planet comes to be turned.
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await withGraphics(page);
    await open(page);
    const { left, right, leftFoot, rightFoot } = await turningKeys(page);
    for (const gap of [left, right, leftFoot, rightFoot]) expect(gap).toBeLessThan(32);
  });

  test("lays every sign clear of the words and the keys", async ({ page }) => {
    // It draws the scene, in software.
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await withGraphics(page);
    await open(page);
    await expect(page.locator(".sign[data-laid]")).toHaveCount(4, { timeout: 90_000 });
    await expect.poll(async () => (await signsOverWords(page)).over, { timeout: 30_000 }).toEqual([]);
    expect((await signsOverWords(page)).shown).toHaveLength(4);
  });

  test("keeps the lines under the headline on the smallest phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    await expect(page.locator(".step-first .lead")).toBeVisible();
  });
});

test.describe("by any pointer", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "laptop", "the same on every width"));

  test("lets every toy that leaves be seen leaving", async ({ page }) => {
    await docs(page);
    expect(await leavings(page)).toEqual({ backdrop: true, picker: true, menuStays: true, panelStays: true, faces: [true, true], entrances: [] });
  });

  test("gives a key switched off its look, and no reach to a key that is hidden", async ({ page }) => {
    await docs(page);
    expect(await states(page)).toEqual({ sort: true, sign: true, hiddenClearReached: false });
  });

  test("gives every row on its way a ground of its own, so that none is read through another", async ({ page }) => {
    await docs(page);
    const seen = await page.locator("#guide-table .room-stage table").evaluate(async (table) => {
      table.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise(requestAnimationFrame);
      table.querySelectorAll<HTMLButtonElement>(".sort")[2].click();
      await new Promise(requestAnimationFrame);
      const flying = [...table.querySelectorAll<HTMLElement>("tbody td")].filter((cell) => cell.getAnimations().length);
      return { flying: flying.length, bare: flying.filter((cell) => getComputedStyle(cell).backgroundColor === "rgba(0, 0, 0, 0)").length };
    });
    expect(seen.flying).toBeGreaterThan(0);
    expect(seen.bare).toBe(0);
  });

  test("opens a menu over the rows that follow it", async ({ page }) => {
    await open(page);
    expect(await menuInRow(page)).toBe(true);
  });

  test("leaves a place where it stands, whatever it is made of", async ({ page }) => {
    await open(page);
    const { rest, hovered } = await placeAsArticle(page);
    expect(rest).toMatch(/^fixed /);
    expect(hovered).toBe(rest);
  });

  test("scrolls no way sideways at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await docs(page);
    expect(await sideways(page), "the docs").toBeLessThanOrEqual(0);
  });

  test("keeps an open place clear of the bar at twice the zoom", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 450 });
    await open(page);
    expect(await cardUnderBar(page)).toBeGreaterThanOrEqual(0);
  });
});
