import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Swiss does: its grid shows itself while the visitor acts, things move from field to
// field, along one axis and then the other, and its own parts work.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/swiss/${view}`);
  await page.waitForLoadState("networkidle");
};

/** Keeps the frames of every move made between fields, for the test to read. */
const recordMoves = (page: Page) =>
  page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches("[data-field], tbody tr")) ((window as unknown as { moves?: unknown[] }).moves ||= []).push(frames);
      return animate.call(this, frames, options);
    };
  });
const moves = (page: Page) => page.evaluate(() => ((window as unknown as { moves?: { translate: string }[][] }).moves ?? []).map((frames) => frames.map((frame) => frame.translate)));

const matches = (page: Page) => page.locator(".evening").evaluateAll((all) => all.map((one) => one.getAttribute("data-match") === "true"));

test("shows its grid while the visitor acts, and hides it again", async ({ page }) => {
  for (const view of ["landing", "app"]) {
    await open(page, view);
    const body = page.locator("body");
    const lines = () => page.evaluate(() => getComputedStyle(document.querySelector(".grid-lines, .app-backdrop")!).opacity);
    // Read once: a retrying matcher would wait for the lines to go again.
    expect(await body.getAttribute("data-acting")).toBeNull();
    expect(await lines()).toBe("0");
    await page.keyboard.press("Shift"); // a modifier alone does nothing to the page
    expect(await body.getAttribute("data-acting")).toBeNull();
    await page.mouse.move(120, 160);
    await page.mouse.move(200, 220);
    await expect(body).toHaveAttribute("data-acting", "");
    await expect.poll(lines).toBe("1");
    await expect(body).not.toHaveAttribute("data-acting", "", { timeout: 8000 });
  }
});

test("moves the evenings that match to the first fields", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Voices", exact: true }).click();
  await expect(page.getByRole("button", { name: "Voices", exact: true })).toHaveAttribute("aria-pressed", "true");
  const found = await matches(page);
  const count = found.filter(Boolean).length;
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThan(found.length);
  expect(found).toEqual(found.map((_, at) => at < count));
  await page.getByRole("button", { name: "All", exact: true }).click();
  expect((await matches(page)).every(Boolean)).toBe(true);
});

test("slides a field across and then down, and not at all under reduced motion", async ({ page }) => {
  await recordMoves(page);
  await open(page);
  await page.getByRole("button", { name: "Percussion", exact: true }).click();
  await expect.poll(async () => (await moves(page)).length).toBeGreaterThan(0);
  for (const [, corner, rest] of await moves(page)) {
    expect(corner.split(" ")[0]).toBe("0px");
    expect(rest).toBe("0px 0px");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByRole("button", { name: "Percussion", exact: true }).click();
  await page.waitForTimeout(300);
  expect(await moves(page)).toEqual([]);
});

test("moves the rows of a sorted table from field to field", async ({ page }) => {
  await recordMoves(page);
  await open(page, "app");
  await page.getByRole("button", { name: /^Customer/ }).click();
  await expect.poll(async () => (await moves(page)).length).toBeGreaterThan(0);
});

test("adds up the seats and the evenings, and holds them", async ({ page }) => {
  await open(page);
  const total = page.locator(".total output");
  const notice = page.locator(".notice");
  await page.getByRole("button", { name: "Hold these seats" }).click();
  await expect(notice).toContainText("Add an evening and choose a seat first");
  await page.locator(".add").first().click();
  await expect(page.locator(".add").first()).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox", { name: "Row A, seat 1, € 24" }).check();
  await page.getByRole("checkbox", { name: "Row F, seat 1, € 12" }).check();
  await expect(total).toHaveText("€ 36");
  await page.locator(".add").nth(1).click();
  await expect(total).toHaveText("€ 72");
  await page.getByRole("button", { name: "Hold these seats" }).click();
  await expect(notice).toContainText("Held for 20 minutes: 2 seats, 2 evenings");
});

test("goes to a section the masthead names", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Hall", exact: true }).click();
  await expect.poll(() => page.locator("#hall").evaluate((section) => Math.abs(section.getBoundingClientRect().top) < window.innerHeight / 3)).toBe(true);
});

test("moves a shape when a field is pressed, and all of them at Enter", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  await stage.focus();
  const first = await stage.screenshot();
  await stage.press("Enter");
  const second = await stage.screenshot();
  expect(second.equals(first)).toBe(false);
  const box = (await stage.boundingBox())!;
  // The middle of the field at the top right.
  await stage.click({ position: { x: (box.width * 5) / 6, y: box.height / 6 } });
  expect((await stage.screenshot()).equals(second)).toBe(false);
});

test("tells the chosen filter, the added evening, and the chosen seat at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const tab = page.locator(".tab").nth(2);
  expect(await toldApart(tab, () => tab.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "the chosen filter").toBeGreaterThan(60);
  const add = page.locator(".add").first();
  expect(await toldApart(add, () => add.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "the added evening").toBeGreaterThan(60);
  const seat = page.locator(".seat").nth(10);
  expect(await toldApart(seat, () => seat.locator("input").evaluate((input: HTMLInputElement) => (input.checked = true))), "the chosen seat").toBeGreaterThan(60);
});
