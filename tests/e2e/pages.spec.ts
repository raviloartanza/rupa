// The pages of a theme (PRD, FR-12; DESIGN.md, Theme page): landing, dashboard, and docs, each
// with its address, chosen in the dock, and the one way between them. Driven on the fixture.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { pageWord, toPage } from "./dock-page";
import { ready, withGraphics } from "./frame-page";
import { up as uncovered } from "./gallery-page";

const address = "/themes/fixture";
const inside = (page: Page) => page.frameLocator("iframe");
const frame = async (page: Page) => (await (await page.waitForSelector("iframe")).contentFrame())!;
const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
/** A heading of each page, which only that page shows: the docs' is their guide's. */
const HEADINGS = { landing: 'h1:text-is("Plan the morning around the water.")', dashboard: 'h1:text-is("The week\'s sailings")', docs: "#guide-name" } as const;

const up = async (page: Page) => {
  await ready(await frame(page));
  await uncovered(page, 10_000);
};
/** The page in view: the others are not on the screen at all. */
const shows = async (page: Page, name: keyof typeof HEADINGS) => {
  await expect(inside(page).locator(HEADINGS[name])).toBeVisible();
  await expect(inside(page).locator(`[data-page]:not([data-page="${name}"]):not([hidden])`)).toHaveCount(0);
  await expect(pageWord(page, name[0].toUpperCase() + name.slice(1))).toHaveAttribute("aria-current", "page");
};
const moving = async (page: Page) => expect(inside(page).locator("html[data-moving]")).toHaveCount(0);

test.beforeEach(async ({ page }) => void (await page.emulateMedia({ reducedMotion: "reduce" })));

test("opens each page at its own address, with its own title, and begins there", async ({ page }) => {
  for (const [name, title] of [
    ["landing", "Fixture | Rupa"],
    ["dashboard", "Fixture dashboard | Rupa"],
    ["docs", "Fixture docs | Rupa"],
  ] as const) {
    await page.goto(name === "landing" ? address : `${address}/${name}`);
    await up(page);
    await shows(page, name);
    await expect(page).toHaveTitle(title);
    await expect(page.locator("iframe")).toHaveCount(1);
    expect(await (await frame(page)).url()).toContain(name === "landing" ? "/frame/fixture" : `/frame/fixture/${name}`);
  }
});

test("goes from page to page by the dock's words, in the one frame, and back and forward with the browser", async ({ page }) => {
  await page.goto(address);
  await up(page);
  const made = await (await frame(page)).url();

  for (const name of ["Dashboard", "Docs", "Landing", "Dashboard"] as const) {
    await toPage(page, name);
    await expect(page).toHaveURL(new RegExp(`${name === "Landing" ? address : `${address}/${name.toLowerCase()}`}$`));
    await shows(page, name.toLowerCase() as keyof typeof HEADINGS);
    await moving(page);
  }
  expect(await (await frame(page)).url(), "the frame was never loaded again").toBe(made);

  await page.goBack();
  await shows(page, "landing");
  await page.goBack();
  await shows(page, "docs");
  await page.goForward();
  await shows(page, "landing");
});

test("goes back to the gallery from whichever page, in one step", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "View as a grid" }).click({ timeout: 5_000 }).catch(() => {});
  await page.goto(address);
  await up(page);
  await toPage(page, "Dashboard");
  await shows(page, "dashboard");
  await toPage(page, "Docs");
  await shows(page, "docs");
  await dock(page).getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL("/");
});

test("keeps the place each page was scrolled to, and begins the docs at their beginning", async ({ page }) => {
  await page.goto(address);
  await up(page);
  const here = await frame(page);
  const at = () => here.evaluate(() => Math.round(window.scrollY));
  await here.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
  await toPage(page, "Docs");
  await shows(page, "docs");
  await expect.poll(at).toBe(0);
  await here.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
  await toPage(page, "Landing");
  await shows(page, "landing");
  await expect.poll(at).toBe(300);
  await toPage(page, "Docs");
  await shows(page, "docs");
  await expect.poll(at).toBe(500);
});

test("leads a link into the guide to the docs, from before the guide had a page", async ({ page }) => {
  await page.goto(`${address}#guide-tooltip`);
  await up(page);
  await expect(page).toHaveURL(/\/themes\/fixture\/docs#guide-tooltip$/);
  await shows(page, "docs");
  const off = () =>
    inside(page)
      .locator("#guide-tooltip")
      .evaluate((room) => Math.abs(room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop)));
  await expect.poll(off).toBeLessThan(4);
});

test("leads from a page to another of the theme's, in the dock and in the address as in the frame", async ({ page }) => {
  await page.goto(address);
  await up(page);
  const here = await frame(page);
  await here.evaluate(() => {
    const link = Object.assign(document.createElement("a"), { href: "/themes/fixture/dashboard", textContent: "To the log" });
    link.dataset.toPage = "dashboard";
    document.querySelector('[data-page="landing"] main')!.prepend(link);
  });
  await inside(page).getByRole("link", { name: "To the log" }).click();
  await expect(page).toHaveURL(/\/themes\/fixture\/dashboard$/);
  await shows(page, "dashboard");
});

test("says that a page is on its way, leaves the page in view to be used, and can be turned back", async ({ page }) => {
  await withGraphics(page);
  await page.goto(address);
  await up(page);
  const here = await frame(page);
  // The next scene waits its turn for long, as on a slow device.
  await here.evaluate(() => {
    const native = window.requestIdleCallback;
    window.requestIdleCallback = (done) => window.setTimeout(done, 8000) as unknown as number;
    Object.assign(window, { quicken: () => void (window.requestIdleCallback = native) });
  });
  await toPage(page, "Dashboard");
  await expect(page).toHaveURL(/dashboard$/);
  await expect(pageWord(page, "Dashboard")).toHaveAttribute("data-waiting", "true");
  await expect(pageWord(page, "Landing")).toHaveAttribute("aria-current", "page");
  await inside(page).getByRole("button", { name: "Spring tide" }).click();
  await expect(inside(page).getByRole("button", { name: "Spring tide" })).toHaveAttribute("aria-pressed", "true");
  await toPage(page, "Landing");
  await expect(page).toHaveURL(address);
  await expect(pageWord(page, "Dashboard")).not.toHaveAttribute("data-waiting");
  await shows(page, "landing");
  await here.evaluate(() => (window as unknown as { quicken(): void }).quicken());
  await toPage(page, "Dashboard");
  await shows(page, "dashboard");
});

// DESIGN.md, Theme page: the new page is built before anything moves, and no light, dark, or
// empty moment lies between the two, with the theme's ground under both. Looked at on a theme
// with a scene on both pages, frame by frame.
test("goes from page to page with no frame lighter or darker than both pages and the ground", async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await withGraphics(page);
  await page.goto("/themes/toy-world");
  await up(page);
  const here = await frame(page);
  // The page without its dock, which is the shell's and stays where it is.
  const clip = async () => ({ x: 0, y: 0, width: page.viewportSize()!.width, height: (await page.locator(".dock .capsule").boundingBox())!.y - 8 });
  const lightness = async () => {
    const { channels } = await sharp(await page.screenshot({ clip: await clip() })).stats();
    return 0.2126 * channels[0].mean + 0.7152 * channels[1].mean + 0.0722 * channels[2].mean;
  };
  const ground = await here.evaluate(() => {
    const ink = document.createElement("canvas").getContext("2d")!;
    ink.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--color-ground");
    ink.fillRect(0, 0, 1, 1);
    const [r, g, b] = ink.getImageData(0, 0, 1, 1).data;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
  await page.waitForTimeout(2000);
  // Paused, so that no scene takes a frame while each moment is pictured: drawn in software, a
  // picture of a scene that runs takes seconds.
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(1000);
  const before = await lightness();

  await pageWord(page, "Dashboard").click();
  // Held where it starts, then set to one moment after another.
  await here.waitForFunction(
    () => {
      const way = document.getAnimations().filter((one) => (one.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition"));
      way.forEach((one) => one.pause());
      return way.length > 0;
    },
    null,
    { timeout: 180_000, polling: "raf" },
  );
  await expect(inside(page).locator('[data-page="dashboard"] canvas'), "the new page's scene, built before anything moved").toBeAttached();
  const seen: number[] = [];
  for (const moment of [50, 150, 250, 350, 450, 550, 650, 749]) {
    await here.evaluate((moment) => document.getAnimations().forEach((one) => (one.effect as KeyframeEffect).pseudoElement && (one.currentTime = moment)), moment);
    seen.push(await lightness());
    if (info.project.name === "laptop" && process.env.KEEP_FRAMES) await page.screenshot({ path: `${process.env.KEEP_FRAMES}/way-${moment}.png` });
  }
  await here.evaluate(() => document.getAnimations().forEach((one) => (one.effect as KeyframeEffect).pseudoElement && one.play()));
  await moving(page);
  await page.waitForTimeout(2000);
  const after = await lightness();
  const [low, high] = [Math.min(before, after, ground) - 4, Math.max(before, after, ground) + 4];
  const told = `${[before, ...seen, after].map(Math.round).join(" ")}, ground ${Math.round(ground)}`;
  for (const one of seen) {
    expect(one, told).toBeGreaterThan(low);
    expect(one, told).toBeLessThan(high);
  }
});

// What a visitor does on one page is found on the other, for the visit (Toy World, the first
// theme with a dashboard).
test("finds in the studio the flag planted on the landing page, and on its planet what the studio publishes", async ({ page }) => {
  await page.goto("/themes/toy-world");
  await up(page);
  const landing = inside(page).locator('[data-page="landing"]');
  // Load the boat level and plant the flag.
  await landing.locator('.sign[data-open-place="harbour"]').click();
  for (const side of ["left", "left", "right", "right"]) await landing.getByRole("button", { name: `Load ${side}` }).click();
  await landing.getByRole("button", { name: "Plant your flag" }).click();

  await toPage(page, "Dashboard");
  const studio = inside(page).locator('[data-page="dashboard"]');
  await expect(studio.locator('.sign[data-pin="harbour"]')).toContainText("just now");
  await expect(studio.locator('.sign[data-pin="meadow"]')).not.toContainText("just now");
  await studio.getByRole("button", { name: "Publish", exact: true }).click();

  await toPage(page, "Landing");
  await expect.poll(() => landing.locator("[data-scene]").getAttribute("data-stands")).toContain('"meadow"');
  // A reload forgets it all: of the landing page, once its address stands.
  await expect(page).toHaveURL(/\/themes\/toy-world$/);
  await page.reload();
  await up(page);
  await expect(landing.locator("[data-scene]")).toHaveAttribute("data-stands", "{}");
});

test("says what a way between pages cost, on a staging address that asks for the trace", async ({ page }) => {
  await page.goto("http://staging-rupa.localhost:3100/themes/toy-world?trace");
  await expect(page.frameLocator(".carrier iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await toPage(page, "Dashboard");
  await expect(page.frameLocator(".carrier iframe").locator("#rupa-trace")).toContainText(/landing to dashboard: \d+ ms in \d+ frames, the longest \d+ ms/, { timeout: 30_000 });
});
