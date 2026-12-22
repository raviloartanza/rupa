import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Hardware does: its knobs turn by drag, keys, and minus and plus; the object follows the
// peak; a preset or a line of the log sets every knob; a firing runs on the needle and the
// lamps; and each panel powers on as it is reached.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/hardware/${view}`);
  await page.waitForLoadState("networkidle");
};

const knob = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
const meter = (page: Page) => page.locator(".meter");

test("turns a knob by arrow keys, by its minus and plus keys, and by a drag", async ({ page }) => {
  await open(page);
  const ramp = knob(page, "Ramp");
  await expect(ramp).toHaveValue("150");
  await ramp.focus();
  await page.keyboard.press("ArrowUp");
  await expect(ramp).toHaveValue("160");
  await expect(page.locator('[data-control="ramp"] output')).toContainText("160");
  await page.getByRole("button", { name: "Ramp down" }).click();
  await expect(ramp).toHaveValue("150");
  const face = page.locator('[data-control="ramp"] .knob-face');
  await face.scrollIntoViewIfNeeded();
  const box = (await face.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const scrolled = await page.evaluate(() => window.scrollY);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 55, { steps: 5 });
  await page.mouse.up();
  // A quarter of the range for a quarter of the drag.
  await expect.poll(async () => Number(await ramp.inputValue())).toBeGreaterThanOrEqual(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test("turns the object with the peak knob", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  const first = await stage.screenshot();
  await knob(page, "Peak temperature").focus();
  await page.keyboard.press("End");
  await expect(stage).toHaveAttribute("data-turn", "1");
  await page.waitForTimeout(100);
  expect((await stage.screenshot()).equals(first)).toBe(false);
});

test("sets every knob from a preset, and redraws the firing curve", async ({ page }) => {
  await open(page);
  const trace = page.locator(".trace");
  const before = await trace.getAttribute("d");
  const preset = page.getByRole("button", { name: "Porcelain", exact: true });
  await preset.click();
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  for (const [name, value] of [["Peak temperature", "1280"], ["Ramp", "120"], ["Hold", "30"], ["Cool", "80"]]) await expect(knob(page, name)).toHaveValue(value);
  expect(await trace.getAttribute("d")).not.toBe(before);
  // A knob turned by hand leaves the preset.
  await knob(page, "Hold").focus();
  await page.keyboard.press("ArrowUp");
  await expect(preset).toHaveAttribute("aria-pressed", "false");
});

test("sets the knobs from a line of the log", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Recall the firing of 5 December" }).click();
  await expect(knob(page, "Peak temperature")).toHaveValue("1000");
  await expect(knob(page, "Ramp")).toHaveValue("100");
});

test("runs a firing on the needle and the lamps, and stops it", async ({ page }) => {
  await open(page);
  await expect(meter(page)).toHaveAttribute("aria-label", "Kiln at 20 °C");
  await page.getByRole("button", { name: "Run a firing" }).click();
  await expect(meter(page)).not.toHaveAttribute("aria-label", "Kiln at 20 °C");
  await expect(page.locator(".lamps .lamp[data-on]")).not.toHaveCount(0);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(meter(page)).toHaveAttribute("aria-label", "Kiln at 20 °C");
  await expect(page.locator(".lamps .lamp[data-on]")).toHaveCount(0);
});

test("shows the end of a firing at once under reduced motion, and powers nothing on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  expect(await page.locator("[data-power]").count()).toBe(0);
  await page.getByRole("button", { name: "Run a firing" }).click();
  await expect(page.locator(".run-state")).toContainText("Done");
});

test("powers each panel as it is reached", async ({ page }) => {
  await open(page);
  const last = page.locator("#order");
  await expect(last).toHaveAttribute("data-power", "off");
  await last.scrollIntoViewIfNeeded();
  await expect(last).not.toHaveAttribute("data-power", /./);
});

test("answers a reservation", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Reserve a K-4" }).click();
  await expect(page.locator(".reserve-answer")).toContainText("Reserved");
});

test("tells the chosen preset, the vent switch, and a lit lamp at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const preset = page.locator(".preset").nth(2);
  expect(await toldApart(preset, () => preset.evaluate((element) => element.setAttribute("aria-pressed", "true"))), "the chosen preset").toBeGreaterThan(60);
  const vent = page.locator(".vent");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  expect(await toldApart(vent, () => vent.locator("input").evaluate((input: HTMLInputElement) => (input.checked = !input.checked))), "the vent switch").toBeGreaterThan(60);
  const lamp = page.locator(".lamps .lamp").first();
  expect(await toldApart(lamp, () => lamp.evaluate((element) => element.setAttribute("data-on", ""))), "a lit lamp").toBeGreaterThan(30);
});
