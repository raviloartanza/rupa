import { expect, test, type Page } from "@playwright/test";

// What Art Deco does: everything mirrors about one line, the lift's needle follows the page, a
// link to a floor rides there behind shut doors, bands and fans open once, the evening is a
// fan the visitor turns to any hour, and the tower's crown shuts when it is pressed. On the
// app screen the chart is a fan of blades.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/art-deco/${view}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

const lift = (page: Page) => page.evaluate(() => Number(document.body.style.getPropertyValue("--lift")));
const length = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);
const to = (page: Page, top: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top);
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length);

/** How far the middle of each element stands from the middle of the window. */
const off = (page: Page, selectors: string[]) =>
  page.evaluate(
    (selectors) =>
      selectors.map((selector) => {
        const box = document.querySelector(selector)!.getBoundingClientRect();
        return [selector, Math.round(Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2))] as const;
      }),
    selectors,
  );

test("stands everything on the centre line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  for (const [selector, distance] of await off(page, [".lift", ".display", ".portal", ".hour-fan", ".triptych", ".ticket", ".coda-fan"])) {
    expect(distance, selector).toBeLessThanOrEqual(1);
  }
  await open(page, "app");
  for (const [selector, distance] of await off(page, [".app-brand", ".app-menu", ".app-title", ".figures", ".chart-groups", ".tabs"])) {
    expect(distance, selector).toBeLessThanOrEqual(1);
  }
});

test("raises the lift's needle from the street to the roof", async ({ page }) => {
  await open(page);
  await expect.poll(() => lift(page)).toBe(0);
  await to(page, await length(page));
  await expect.poll(() => lift(page)).toBe(1);
});

test("rides to a floor behind shut doors, and leaves the address and the focus as a link does", async ({ page }) => {
  await open(page);
  await to(page, 0);
  const car = page.locator(".ride");
  const link = page.locator(".floors").getByRole("link", { name: "Reserve" });
  await expect(car).toBeHidden();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(car).toBeVisible();
  await expect(car).toHaveText("Reserve");
  // The needle is on its way before the page has moved.
  expect(await lift(page)).toBeGreaterThan(0.5);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(car).toBeHidden();
  expect(await page.evaluate(() => location.hash)).toBe("#reserve");
  await expect.poll(() => page.locator("#reserve").evaluate((part) => Math.round(part.getBoundingClientRect().top))).toBeLessThan(150);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Night")).toBeFocused();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
});

test("goes straight to a floor under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.locator(".floors").getByRole("link", { name: "Tables" }).click();
  await expect(page.locator(".ride")).toBeHidden();
  expect(await page.evaluate(() => location.hash)).toBe("#places");
});

test("opens each band and fan as it is reached, and leaves it open", async ({ page }) => {
  await open(page);
  const shut = page.locator("[data-shut]");
  expect(await shut.count()).toBeGreaterThan(0);
  const long = await length(page);
  for (let at = 0; at <= long; at += 250) {
    await to(page, at);
    await page.waitForTimeout(60);
  }
  await expect(shut).toHaveCount(0);
  await to(page, 0);
  await page.waitForTimeout(100);
  await expect(shut).toHaveCount(0);
});

test("turns the evening's fan to the chosen hour", async ({ page }) => {
  await open(page);
  const card = page.locator(".hour-card");
  const chosen = page.locator(".hour-blade[data-on]");
  await expect(card).toContainText("foxtrot");
  const before = await chosen.getAttribute("d");
  await page.getByRole("button", { name: "10 pm" }).click();
  await expect(card).toContainText("Second set");
  await expect(page.getByRole("button", { name: "10 pm" })).toHaveAttribute("aria-pressed", "true");
  await expect(chosen).toHaveCount(1);
  expect(await chosen.getAttribute("d")).not.toBe(before);
});

test("takes a place, counts the guests, and holds the table", async ({ page }) => {
  await open(page);
  const total = page.locator(".total");
  await expect(total).toContainText("€ 128");
  await page.getByRole("button", { name: "Take it: The Balcony" }).click();
  await expect(page.locator(".place[data-chosen] h3")).toHaveText("The Balcony");
  await expect(total).toContainText("€ 96");
  await page.getByRole("button", { name: "One guest fewer" }).click();
  await expect(page.getByRole("button", { name: "One guest fewer" })).toBeDisabled();
  await expect(total).toContainText("1 guest, The Balcony");
  for (let i = 0; i < 7; i++) await page.getByRole("button", { name: "One guest more" }).click();
  await expect(page.getByRole("button", { name: "One guest more" })).toBeDisabled();
  await page.getByLabel("Night").selectOption("Saturday");
  await page.getByRole("button", { name: "Hold it" }).click();
  await expect(page.locator(".answer")).toHaveText("Held: a table for 8 on Saturday at The Balcony. Write to table@maraval.example to confirm.");
});

test("shuts the crown of the tower when pressed", async ({ page }) => {
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  await page.waitForTimeout(3_000);
  const crowned = await stage.locator("canvas").screenshot();
  await stage.click();
  await expect.poll(async () => (await stage.locator("canvas").screenshot()).equals(crowned)).toBe(false);
});

test("draws the chart as a fan, each blade as long as its count", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "app");
  const blades = await page.locator(".chart-bar").evaluateAll((bars) =>
    bars.map((bar) => {
      const element = bar as HTMLElement;
      return [element.offsetHeight / element.parentElement!.offsetHeight, Number(element.style.getPropertyValue("--value")), getComputedStyle(element).rotate];
    }),
  );
  expect(blades).toHaveLength(16);
  for (const [long, value] of blades) expect(Math.abs((long as number) - (value as number))).toBeLessThan(0.02);
  expect(new Set(blades.map(([, , turned]) => turned)).size).toBe(16);
});

test("stands the doors open and moves nothing under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("[data-shut]")).toHaveCount(0);
  expect(await running(page)).toBe(0);
  await to(page, await length(page));
  await expect.poll(() => lift(page)).toBe(1);
  expect(await running(page)).toBe(0);
});
