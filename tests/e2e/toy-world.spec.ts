// Toy World's own page: the four places on its planet, what is done in each, and the flags.
// No graphics card is claimed except where the planet itself is asked about, so the still
// stands where the scene would and this is quick.
import { expect, test, type Page } from "@playwright/test";
import { ready, withGraphics } from "./frame-page";

const sign = (page: Page, name: string) => page.getByRole("navigation", { name: "Places on the planet" }).getByRole("button", { name, exact: true });
const card = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const flags = (page: Page) => page.getByRole("banner").getByRole("progressbar", { name: "Flags planted" });

/** Each place, and the shortest way through its activity: the controls to press, in order. */
const WAYS: [name: string, presses: (string | RegExp)[]][] = [
  ["Harbour", ["Load left", "Load left", "Load right", "Load right"]],
  ["Observatory", ["Star 1", "Star 2", "Star 3", "Star 4", "Star 5"]],
  ["Garden", ["Rose", "Sunflower", "Water it", "Water it"]],
  ["Workshop", [/^Peg 1:/, /^Peg 1:/, /^Peg 2:/, /^Peg 3:/, /^Peg 3:/]],
];

async function open(page: Page) {
  await page.goto("/frame/toy-world");
  await ready(page);
}

test("opens each place, finishes its activity, and plants a flag that stays", async ({ page }) => {
  await open(page);
  let planted = 0;
  for (const [name, presses] of WAYS) {
    await sign(page, name).click();
    const place = card(page, name);
    await expect(place.getByRole("heading", { name })).toBeFocused();
    await expect(place.getByRole("button", { name: "Plant your flag" })).toBeHidden();
    for (const press of presses) await place.getByRole("button", { name: press }).click();
    await place.getByRole("button", { name: "Plant your flag" }).click();
    await expect(place).toBeHidden();
    await expect(flags(page)).toHaveAttribute("aria-valuenow", String(++planted));
    await expect(sign(page, name)).toHaveAttribute("data-done", "");
  }
  // Come back to the first: it is as it was left.
  await sign(page, "Harbour").click();
  await expect(card(page, "Harbour").getByRole("status")).toContainText("Level");
  await expect(flags(page)).toHaveAttribute("aria-valuenow", "4");
});

// PRD, The theme: the story ends where it began, on the planet.
test("goes from the last screen back up to the planet, to the next place without a flag, and spins it once all have one", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const onward = page.getByRole("button", { name: /^(Plant the next flag|Give it a spin)$/ });
  const top = () => page.evaluate(() => window.scrollY);
  await expect(onward).toHaveText("Plant the next flag");
  await onward.click();
  await expect(card(page, "Harbour").getByRole("heading", { name: "Harbour" })).toBeFocused();
  expect(await top()).toBeLessThan(2);
  await page.keyboard.press("Escape");
  for (const [name, presses] of WAYS) {
    await sign(page, name).click();
    const place = card(page, name);
    for (const press of presses) await place.getByRole("button", { name: press }).click();
    await place.getByRole("button", { name: "Plant your flag" }).click();
    await expect(place).toBeHidden();
  }
  await expect(onward).toHaveText("Give it a spin");
  const turned = () => page.locator("[data-scene]").evaluate((stage: HTMLElement) => Number(stage.dataset.turn ?? 0));
  const before = await turned();
  await onward.click();
  await expect.poll(turned).toBeCloseTo(before + Math.PI * 2);
  expect(await top()).toBeLessThan(2);
});

test("reaches the places by keyboard in their order, and puts one down with Escape", async ({ page }) => {
  await open(page);
  // No scene comes here, so there is nothing to turn: the signs follow the hero's main button.
  await page.getByRole("button", { name: "Go to the harbour" }).focus();
  for (const [name] of WAYS) {
    await page.keyboard.press("Tab");
    await expect(sign(page, name)).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(card(page, "Workshop").getByRole("heading", { name: "Workshop" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(card(page, "Workshop")).toBeHidden();
  await expect(sign(page, "Workshop")).toBeFocused();
});

test("turns the planet to the place in focus", async ({ page }) => {
  // It draws the scene, in software.
  test.slow();
  await withGraphics(page);
  await open(page);
  await expect(page.locator("[data-scene] canvas")).toHaveCount(1, { timeout: 60_000 });
  const stage = page.locator("[data-scene]");
  await page.getByRole("button", { name: "Turn it to the right" }).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(stage).toHaveAttribute("data-face", "observatory", { timeout: 30_000 });
});

test("puts a pressed sign down onto its side, as it does every key", async ({ page }) => {
  await page.goto("/frame/toy-world");
  await ready(page);
  const one = page.locator(".sign").first();
  await one.hover();
  await page.waitForTimeout(800);
  const rest = (await one.boundingBox())!;
  await page.mouse.down();
  await page.waitForTimeout(400);
  const pressed = (await one.boundingBox())!;
  await page.mouse.up();
  expect(pressed.y - rest.y, "down").toBeGreaterThan(2);
  expect(Math.abs(pressed.width - rest.width), "no smaller").toBeLessThan(1);
});

test("draws an ordinary switch beside the one of day and night", async ({ page }) => {
  await page.goto("/frame/toy-world/docs");
  await ready(page);
  const plain = page.locator("#guide-switch .room-stage .switch.plain");
  await expect(plain).toHaveCount(1);
  // No night laid over it, and no moon cut into its knob.
  const drawn = () => plain.evaluate((one) => [getComputedStyle(one, "::after").content, getComputedStyle(one, "::before").boxShadow]);
  expect(await drawn()).toEqual(["none", "none"]);
  const track = () => plain.evaluate((one) => getComputedStyle(one).backgroundColor);
  const on = await track();
  await plain.click();
  await expect.poll(track).not.toBe(on);
  expect(await drawn()).toEqual(["none", "none"]);
});
