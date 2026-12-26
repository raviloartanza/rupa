// The measuring page of a frame (/frame/<slug>?measure), on a host name that starts with
// `staging-`: this browser takes any name under `localhost` for this machine. It draws in
// software, so each row is held very short: that the page runs through is what is tested,
// never a figure.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ready, withGraphics } from "./frame-page";

const staging = "http://staging-rupa.localhost:3100";
const QUICK = { settle: 0, settleFrames: 1, length: 0, lengthFrames: 2, watch: 500, home: 1, journey: 200 };

const panel = (page: Page) => page.locator("[data-measure]");
const button = (page: Page, name: string) => panel(page).getByRole("button", { name });

async function open(page: Page, address: string, pace: Partial<typeof QUICK> = {}) {
  await withGraphics(page);
  await page.addInitScript((given) => void (window.rupaMeasure = given), { ...QUICK, ...pace });
  await page.goto(address);
}

const results = (page: Page, timeout = 60_000) => expect(button(page, "Copy results")).toBeVisible({ timeout });

test("runs through, gives a table, and copies it as text, by keyboard too", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, `${staging}/frame/fixture?measure`);
  await results(page);

  for (const row of ["As shipped, step 0", "As shipped, again", "After all the judge's steps"]) await expect(panel(page).getByRole("rowheader", { name: row })).toBeVisible();
  await expect(panel(page).getByRole("row").filter({ hasText: "not measured" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include("[data-measure]").analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.keyboard.press("Tab");
  await expect(button(page, "Copy results")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toContainText("Copied.");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Rupa scene measure: fixture,");
  for (const part of ["DEVICE", "Graphics card, as WebGL names it:", "First frame:", "WHAT COSTS WHAT", "As shipped, step 0 |", "NOTES"]) expect(text).toContain(part);
  expect(text).not.toMatch(/undefined|NaN|\[object/);
});

test("measures the page of a theme without a scene: at rest, pointed at, turned, and scrolled", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, `${staging}/frame/kinetic-type?measure`);
  await results(page);

  for (const row of ["At rest in the hero", "Another view, and back", "One slow scroll to the end"]) await expect(panel(page).getByRole("rowheader", { name: row })).toBeVisible();
  await expect(panel(page).getByRole("row").filter({ hasText: "not measured" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).include("[data-measure]").analyze()).violations).toEqual([]);

  await button(page, "Copy results").click();
  await expect(panel(page)).toContainText("Copied.");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  for (const part of ["Rupa page measure: kinetic-type,", "DEVICE", "FRAMES", "over the hero |", "NOTES"]) expect(text).toContain(part);
  expect(text).not.toMatch(/undefined|NaN|\[object/);
});

test("shows the text selected where the clipboard is refused", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refused")) } }));
  await open(page, `${staging}/frame/fixture?measure`);
  await results(page);
  await button(page, "Copy results").click();

  const area = panel(page).getByRole("textbox", { name: "The results as text" });
  await expect(area).toBeFocused();
  expect(await area.evaluate((element: HTMLTextAreaElement) => element.selectionEnd - element.selectionStart === element.value.length && element.value.includes("WHAT COSTS WHAT"))).toBe(true);
});

test("says that a hidden tab spoiled the run, and starts again", async ({ page }) => {
  await open(page, `${staging}/frame/fixture?measure`, { watch: 60_000 });
  await expect(panel(page)).toContainText("Keep this tab in front");

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(panel(page)).toContainText("The tab was hidden, or not in front.");
  await expect(panel(page).getByRole("table")).toHaveCount(0);

  await button(page, "Start again").click();
  await expect(panel(page)).toContainText("Keep this tab in front");
});

test("is nowhere but on a staging address that asks for it, and a visit loads none of it", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) scripts.push(response.text().catch(() => ""));
  });
  const loaded = async () => (await Promise.all(scripts.splice(0))).join();
  await withGraphics(page);

  for (const address of ["/frame/fixture?measure", `${staging}/frame/fixture`]) {
    await page.goto(address);
    await ready(page);
    await expect(panel(page), address).toHaveCount(0);
    expect(await loaded(), address).not.toContain("Measuring this scene");
  }
  // The same words are what the measuring page's own script carries.
  await page.goto(`${staging}/frame/fixture?measure`);
  await expect(panel(page)).toContainText("Measuring this scene");
  expect(await loaded()).toContain("Measuring this scene");
});

// A laptop with hardware acceleration switched off: that is the finding, and timing rows of
// a scene drawn by the processor would hold the page for minutes.
test("says that the scene is drawn in software, and measures no row", async ({ page }) => {
  await page.addInitScript((given) => void (window.rupaMeasure = given), QUICK);
  await page.goto(`${staging}/frame/fixture?measure`);
  await results(page);
  await expect(panel(page)).toContainText("Not measured: this browser draws in software");
  await expect(panel(page).getByRole("rowheader")).toHaveCount(0);
});

// A large screen's passes, on the theme that has them. Software draws it at seconds a frame,
// so the window is low, and only the laptop's run takes it.
test("takes a large screen's passes apart", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "one window of the large form is enough");
  test.setTimeout(400_000);
  await page.setViewportSize({ width: 768, height: 240 });
  await open(page, `${staging}/frame/object-stage?measure`);
  await results(page, 380_000);

  await expect(panel(page)).toContainText("One slow scroll");
  await expect(panel(page)).toContainText("Late frames between the stations");
  const rows = ["At rest at station 1", "At rest at station 4", "Without bloom", "The scene alone, no passes (stand-in)", "Turning, shadow redrawn", "Turning, shadow not redrawn (stand-in)", "Without multisampling (stand-in)"];
  for (const row of rows) await expect(panel(page).getByRole("rowheader", { name: row })).toBeVisible();
  await expect(panel(page).getByRole("row").filter({ hasText: "not measured" })).toHaveCount(0);
});
