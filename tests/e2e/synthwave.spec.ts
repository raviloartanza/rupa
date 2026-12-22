// What Synthwave does: the page is a drive. The horizon turns with the wheel, or with a drag on
// the road; reading the page drives down it, so the needle climbs and the sun goes down; the
// dial finds the programmes; and flashing the headlights sends a request in.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

const open = async (page: Page) => {
  await page.goto("/frame/synthwave/landing");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

const left = async (part: Locator) => (await part.boundingBox())!.x;
const top = async (part: Locator) => (await part.boundingBox())!.y;
const toEnd = (page: Page) => page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));

test("turns the horizon with the wheel", async ({ page }) => {
  await open(page);
  const hills = page.locator(".road .hills");
  const before = await left(hills);
  await page.getByRole("slider", { name: "Steer" }).fill("100");
  // Turning right sends the horizon to the left.
  await expect.poll(() => left(hills)).toBeLessThan(before - 30);
  await page.getByRole("slider", { name: "Steer" }).fill("-100");
  await expect.poll(() => left(hills)).toBeGreaterThan(before + 30);
});

test("keeps the beacon and its line above the dashboard on the first screen", async ({ page, isMobile }) => {
  // A short laptop window is the tight case; a phone and a tablet keep their own size.
  if (!isMobile) await page.setViewportSize({ width: 1280, height: 720 });
  await open(page);
  const line = (await page.locator(".hint").boundingBox())!;
  expect(line.y + line.height).toBeLessThanOrEqual(await top(page.locator(".dash")));
});

test("steers by a drag across the road, and straightens when let go", async ({ page }) => {
  await open(page);
  const road = page.locator(".road");
  const steer = () => road.evaluate((element) => Number(getComputedStyle(element).getPropertyValue("--steer")));
  const box = (await page.locator(".drive").boundingBox())!;
  await page.mouse.move(box.x + 8, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 208, box.y + 12, { steps: 6 });
  await expect.poll(steer).toBeGreaterThan(0.3);
  await page.mouse.up();
  await expect.poll(steer).toBe(0);
});

test("drives down the page: the needle climbs and the kilometres add up", async ({ page }) => {
  await open(page);
  const speed = page.locator("[data-speed]");
  const cruising = Number(await speed.textContent());
  const fastest = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        const needle = document.querySelector("[data-speed]")!;
        let [frames, most] = [0, 0];
        const step = () => {
          scrollBy({ top: 60, behavior: "instant" });
          most = Math.max(most, Number(needle.textContent));
          if (++frames < 30) requestAnimationFrame(step);
          else done(most);
        };
        requestAnimationFrame(step);
      }),
  );
  expect(fastest).toBeGreaterThan(cruising + 20);
  await expect(page.locator("[data-km]")).not.toHaveText("0.0");
  await expect.poll(async () => Number(await speed.textContent()), { timeout: 8000 }).toBe(cruising);
});

test("sets the sun as the page is read", async ({ page }) => {
  await open(page);
  const sun = page.locator(".road .sun");
  const high = await top(sun);
  await toEnd(page);
  await expect.poll(() => top(sun)).toBeGreaterThan(high + 60);
});

test("leaves one sun at the dawn under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await toEnd(page);
  // Below the horizon, where the floor hides it; the dawn panel's own sun is the one that shows.
  const horizon = await top(page.locator(".road .floor"));
  await expect.poll(() => top(page.locator(".road .sun"))).toBeGreaterThanOrEqual(horizon);
});

test("finds a programme on the dial, and only static between two", async ({ page }) => {
  await open(page);
  const dial = page.getByRole("slider", { name: "Frequency" });
  const readout = page.locator(".readout");
  await dial.fill("946");
  await expect(readout).toContainText("Night Shift");
  await expect(page.locator("[data-radio]")).toContainText("Night Shift");
  await expect(page.getByRole("button", { name: /Night Shift/ })).toHaveAttribute("aria-pressed", "true");
  await dial.fill("970");
  await expect(readout).toContainText("static");
  await page.getByRole("button", { name: /Last Call/ }).click();
  await expect(dial).toHaveValue("999");
  await expect(readout).toContainText("Last Call");
});

test("flashes the headlights and takes the request", async ({ page }) => {
  await open(page);
  await page.getByLabel("Song").fill("Harbour Lights");
  await page.getByLabel("Where are you?").fill("Leeds");
  await page.getByRole("button", { name: "Flash your headlights" }).click();
  await expect(page.locator(".answer")).toContainText("Leeds");
  await expect(page.locator(".answer")).toContainText("Harbour Lights");
  await expect(page.locator(".beams")).toHaveAttribute("data-flash", "1");
  await expect(page.locator("[data-object]")).toHaveAttribute("data-post", "1");
});

test("stands still under reduced motion, and can still be steered", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const sun = page.locator(".road .sun");
  const high = await top(sun);
  // Read some way down: the sun has not gone with it.
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight / 3, behavior: "instant" }));
  await page.waitForTimeout(200);
  expect(await top(sun)).toBeCloseTo(high, 0);
  await toEnd(page);
  await page.getByRole("button", { name: /Slow Lane/ }).click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const before = await left(page.locator(".road .hills"));
  await page.getByRole("slider", { name: "Steer" }).fill("100");
  expect(await left(page.locator(".road .hills"))).toBeLessThan(before - 30);
});

test("tells the tuned preset at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const preset = page.locator(".presets button").last();
  expect(await toldApart(preset, () => preset.evaluate((element) => element.setAttribute("aria-pressed", "true")))).toBeGreaterThan(60);
});
