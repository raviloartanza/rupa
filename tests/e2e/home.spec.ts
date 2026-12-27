import { expect, test, type Page } from "@playwright/test";
import { openBar, SENTENCE as sentence } from "./gallery-page";

/** The mode switch, in the menu that its button opens. */
async function modes(page: Page) {
  await openBar(page);
  await page.getByRole("button", { name: "Mode" }).click();
  return page.getByRole("group", { name: "Mode" });
}

/** A computed colour as red, green, blue, whatever form the browser reports it in. */
async function rgb(page: Page, property: "color" | "backgroundColor") {
  return page.evaluate((property) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = getComputedStyle(document.body)[property];
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, property);
}

const black = [18, 14, 12];
const white = [235, 231, 223];

test("shows the logo, the name, and what Rupa is for", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Rupa | Theme Gallery");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Rupa | Theme Gallery");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Rupa");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const banner = page.getByRole("banner");
  await expect(banner.getByText("Rupa", { exact: true })).toBeVisible();
  const logo = banner.locator(".nav-brand img:visible");
  await expect(logo).toHaveCount(1);
  // The logo stays sharp at a multiple of 4 px. Measured as laid out: a sheet that opens
  // is drawn smaller while it grows.
  expect(await logo.evaluate((img: HTMLImageElement) => img.offsetWidth % 4)).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(sentence);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /coding agent/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

for (const [mode, colorScheme, ground, ink, logo] of [
  ["Light", "light", white, black, "rupa_black"],
  ["Dark", "dark", black, white, "rupa_white"],
] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("follows the system", async ({ page }) => {
      await page.goto("/");
      expect(await rgb(page, "backgroundColor")).toEqual(ground);
      expect(await rgb(page, "color")).toEqual(ink);
      const source = await page.getByRole("banner").locator(".nav-brand img:visible").evaluate((img: HTMLImageElement) => img.currentSrc);
      expect(source).toContain(logo);
    });
  });
}

test("wears the mode the visitor chooses, keeps it, and goes back to the system's", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const group = await modes(page);
  await expect(group.getByRole("radio", { name: "System" })).toBeChecked();
  await group.getByRole("radio", { name: "Dark" }).click();
  await expect.poll(() => rgb(page, "backgroundColor")).toEqual(black);
  // Chosen, it is in place before the first paint of the next visit.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await modes(page);
  await expect(group.getByRole("radio", { name: "Dark" })).toBeChecked();
  expect(await rgb(page, "backgroundColor")).toEqual(black);
  await group.getByRole("radio", { name: "System" }).click();
  await expect.poll(() => rgb(page, "backgroundColor")).toEqual(white);
  expect(await page.evaluate(() => localStorage.getItem("rupa.mode"))).toBeNull();
});

// The colours change in a view transition, whose callback runs a frame or more later. The
// choice itself has to stand at once, or the pressed radio springs back under the finger.
test("keeps the chosen mode on while the light is still changing", async ({ page }) => {
  await page.addInitScript(() => {
    document.startViewTransition = ((apply: () => void) => void setTimeout(apply, 2000)) as never;
  });
  await page.goto("/");
  const radio = (await modes(page)).getByRole("radio", { name: "Dark" });
  // Asked of the element itself: its menu has closed with the choice.
  const element = (await radio.elementHandle())!;
  await radio.click();
  expect(await element.isChecked()).toBe(true);
});

test("sets its text in Antonio and Instrument Sans, self-hosted", async ({ page }) => {
  await page.goto("/");
  const font = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).fontFamily);
  expect(await font("header .type-name")).toContain("Antonio");
  expect(await font("h1")).toContain("Instrument Sans");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family);
  });
  expect(loaded).toEqual(expect.arrayContaining(["Antonio", "Instrument Sans"]));
});

test("asks no other party for anything, and logs no error", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith("data:"))).toEqual([]);
  expect(errors).toEqual([]);
});
