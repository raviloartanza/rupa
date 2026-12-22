import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { toldApart } from "./pixels";

// What Swiss does: its grid shows itself while the visitor acts, things move from field to
// field, along one axis and then the other, a family brings its shape to the middle of the
// object, and the chosen evenings set themselves as a poster.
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

/** The object live and at rest, with nothing of the stage drawn under its canvas. */
async function bare(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.keyboard.press("Shift");
  await expect(page.locator("[data-object]")).toHaveAttribute("data-live", "");
  await page.addStyleTag({ content: "[data-object] { background: none !important; border-color: transparent !important }" });
}

/** The pixels of a part of the stage that are not the page's white ground, and how many are the accent's red. */
async function inked(page: Page, part: { x: number; y: number; width: number; height: number }) {
  await page.locator("[data-object]").scrollIntoViewIfNeeded();
  const box = (await page.locator("[data-object]").boundingBox())!;
  const clip = { x: box.x + box.width * part.x, y: box.y + box.height * part.y, width: box.width * part.width, height: box.height * part.height };
  const { data, info } = await sharp(await page.screenshot({ clip, scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let [all, red] = [0, 0];
  for (let i = 0; i < info.width * info.height * 3; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (r < 240 || g < 240 || b < 240) all++;
    if (r > 150 && g < 140 && b < 140 && r - g > 70) red++;
  }
  return { all, red };
}

test("stands every shape whole in its field", async ({ page }) => {
  await bare(page);
  // The bottom edge of the canvas, under the field where the cone starts, and the two lines inside it.
  for (const y of [1 / 3, 2 / 3, 0.985]) {
    expect((await inked(page, { x: 0.02, y: y - 0.004, width: 0.96, height: 0.012 })).all, `the line at ${y}`).toBe(0);
  }
});

test("brings the shape of the chosen family to the middle, in the accent", async ({ page }) => {
  await bare(page);
  const middle = { x: 0.34, y: 0.34, width: 0.32, height: 0.32 };
  expect((await inked(page, middle)).all).toBe(0);
  const key = page.getByRole("button", { name: "Strings, triangle" });
  await key.click();
  await expect(key).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await inked(page, middle)).red).toBeGreaterThan(200);
  // The programme follows, and the other way round.
  await expect(page.getByRole("button", { name: "Strings", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(key).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await inked(page, middle)).all).toBe(0);
});

test("sets the chosen evenings as a poster, in the order of their dates", async ({ page }) => {
  await open(page);
  const rows = page.locator(".sheet-dates li");
  await expect(rows).toHaveCount(0);
  await page.getByRole("button", { name: "Add 4 February, Skin and wood" }).click();
  await page.getByRole("button", { name: "Add 14 January, Glass harmonics" }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("14.01");
  await expect(rows.nth(1)).toContainText("04.02");
  // Nothing of a row is cut off.
  for (const row of await rows.all()) {
    const whole = await row.evaluate((li) => {
      const room = li.getBoundingClientRect();
      return [...li.children].every((child) => {
        const box = child.getBoundingClientRect();
        return box.top >= room.top - 1 && box.bottom <= room.bottom + 1 && box.right <= room.right + 1;
      });
    });
    expect(whole).toBe(true);
  }
});

test("keeps nine evenings on the poster", async ({ page }) => {
  await open(page);
  for (const button of await page.locator(".add").all()) await button.click();
  await expect(page.locator(".sheet-dates li")).toHaveCount(9);
  const sheet = (await page.locator(".sheet").boundingBox())!;
  for (const row of await page.locator(".sheet-dates li").all()) {
    const box = (await row.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(sheet.y + sheet.height + 1);
    const inside = await row.evaluate((li) => [...li.children].every((child) => child.getBoundingClientRect().right <= li.getBoundingClientRect().right + 1 && child.getBoundingClientRect().top >= li.getBoundingClientRect().top - 2));
    expect(inside).toBe(true);
  }
});

test("tells the chosen filter, the added evening, and the chosen seat at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const tab = page.locator(".programme .tab").nth(2);
  expect(await toldApart(tab, () => tab.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "the chosen filter").toBeGreaterThan(60);
  const add = page.locator(".add").first();
  expect(await toldApart(add, () => add.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "the added evening").toBeGreaterThan(60);
  const seat = page.locator(".seat").nth(10);
  expect(await toldApart(seat, () => seat.locator("input").evaluate((input: HTMLInputElement) => (input.checked = true))), "the chosen seat").toBeGreaterThan(60);
});
