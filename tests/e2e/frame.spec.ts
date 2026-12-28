// A theme on a page of its own, shown on the fixture, which a build takes only when
// RUPA_FIXTURE asks for it (.github/workflows/checks.yml).
import { expect, test, type Frame, type Page } from "@playwright/test";
import { resolve } from "../../src/engine/resolve";
import { theme } from "../fixtures/theme/theme";
import { ready, withGraphics } from "./frame-page";

const frame = "/frame/fixture";

const property = (page: Page | Frame, name: string) => page.locator("html").evaluate((root, name) => getComputedStyle(root).getPropertyValue(name).trim(), name);

/** A CSS value as the browser compares it: a build may write it in another form. */
const painted = (page: Page | Frame, value: string) =>
  page.locator("body").evaluate((_, value) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].join();
  }, value);

const ground = async (page: Page | Frame, palette: string) => {
  expect(await painted(page, await property(page, "--color-ground"))).toBe(await painted(page, resolve(theme, { palette, pair: "plain" })["color-ground"]));
};

test("shows the theme's page in its default look, asks no other party, and logs no error", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(frame);
  await ready(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await ground(page, "chalk");
  // The still stands where the browser has no graphics card to draw with.
  await expect(page.locator("[data-scene] .still")).toBeVisible();
  await expect(page.locator("[data-scene] canvas")).toHaveCount(0);
  expect(requests.filter((url) => !url.startsWith(baseURL!) && !url.startsWith("data:"))).toEqual([]);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("wears the look of its address, and the default for what it does not know", async ({ page }) => {
  await page.goto(`${frame}?palette=night&pair=journal`);
  await ready(page);
  await ground(page, "night");
  expect(await property(page, "--font-display")).toContain("Playfair Display");
  await expect(page.locator("html")).toHaveAttribute("data-scheme", "dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-pending", /.*/);

  await page.goto(`${frame}?palette=${encodeURIComponent("</style><script>alert(1)</script>")}&pair=__proto__&own=zzzzzz`);
  await ready(page);
  await ground(page, "chalk");
  expect(await property(page, "--font-display")).toContain("Instrument Sans");
});

test("starts its scene on a device that can draw it, and not where data is saved or colours are forced", async ({ page, browser }) => {
  await withGraphics(page);
  await page.goto(frame);
  await ready(page);
  await expect(page.locator("[data-scene] canvas")).toHaveCount(1);
  await expect(page.locator("[data-scene] .still")).toBeHidden();

  for (const refuse of ["data", "colours"] as const) {
    const context = await browser.newContext({ forcedColors: refuse === "colours" ? "active" : "none" });
    const other = await context.newPage();
    await withGraphics(other);
    if (refuse === "data") await other.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
    await other.goto(new URL(frame, page.url()).href);
    await ready(other);
    await expect(other.locator("[data-scene] canvas"), refuse).toHaveCount(0);
    await context.close();
  }
});

test("draws the moment it is told while its clock is held", async ({ page }) => {
  await withGraphics(page);
  await page.addInitScript(() => void (window.rupaHeld = true));
  await page.goto(frame);
  await page.waitForFunction(() => window.rupaClock);
  const at = async (seconds: number) => {
    await page.evaluate((seconds) => window.rupaClock!.seek(seconds), seconds);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    return page.screenshot();
  };
  const start = await at(0);
  const later = await at(2.5);
  expect(later.equals(start)).toBe(false);
  // Held, nothing moves on by itself, and the same moment is the same picture again.
  await page.waitForTimeout(300);
  expect((await page.screenshot()).equals(later)).toBe(true);
  expect((await at(0)).equals(start)).toBe(true);
});

/** The frame inside a page of the same origin, with what it says collected. */
async function embed(page: Page) {
  await page.goto("/");
  await page.evaluate((source) => {
    const said: unknown[] = [];
    Object.assign(window, { said });
    window.addEventListener("message", (event) => said.push(event.data));
    const iframe = document.body.appendChild(document.createElement("iframe"));
    // Over all that the host page draws.
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    iframe.src = source;
  }, frame);
}

const said = (page: Page) => page.evaluate(() => (window as unknown as { said: { type: string }[] }).said.map((message) => message.type));

/** Embedded, told to start its scene, and drawn whole. */
async function held(page: Page) {
  await embed(page);
  await expect.poll(() => said(page)).toContain("rupa:words");
  await tell(page, { type: "rupa:go" });
  await expect.poll(() => said(page)).toContain("rupa:ready");
  return page.frames()[1];
}

// Flown into from the gallery, the page is built in the dark and seen afterwards: what it
// opens with must not have been spent by then.
test("builds its scene when told to, and opens only once told that it is seen", async ({ page }) => {
  test.slow(); // a scene built in software
  await withGraphics(page);
  await page.goto("/");
  await page.evaluate(() => {
    const said: unknown[] = [];
    Object.assign(window, { said });
    window.addEventListener("message", (event) => said.push(event.data));
    const iframe = document.body.appendChild(document.createElement("iframe"));
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    iframe.src = "/frame/toy-world";
  });
  await expect.poll(() => said(page)).toContain("rupa:words");
  await tell(page, { type: "rupa:go" });
  await expect.poll(() => said(page), { timeout: 60_000 }).toContain("rupa:ready");
  // Its world is built, and no sign of it is laid: they are, a second into the opening.
  const laid = page.frames()[1].locator("[data-pin][data-laid]");
  await page.waitForTimeout(3000);
  await expect(laid).toHaveCount(0);
  await tell(page, { type: "rupa:open" });
  await expect(laid).toHaveCount(4, { timeout: 60_000 });
});

// Come to from the gallery, what arrives is already whole (DESIGN.md, Into the theme).
test("come to from the gallery, stands at the end of its opening before it says it has its words", async ({ page }) => {
  await page.goto("/");
  /** The movements with an end that still run at the moment the frame says so. */
  const running = (source: string) =>
    page.evaluate(
      (source) =>
        new Promise<number>((done) => {
          document.querySelector("iframe")?.remove();
          const iframe = document.body.appendChild(document.createElement("iframe"));
          const heard = (event: MessageEvent) => {
            if (event.data?.type !== "rupa:words" || event.source !== iframe.contentWindow) return;
            window.removeEventListener("message", heard);
            done(iframe.contentDocument!.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity && one.playState === "running").length);
          };
          window.addEventListener("message", heard);
          iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
          iframe.src = source;
        }),
      source,
    );
  // By its address the theme opens: its controls and its words are still on their way.
  expect(await running("/frame/object-stage")).toBeGreaterThan(0);
  expect(await running("/frame/object-stage?settled")).toBe(0);
});

const tell = (page: Page, message: unknown) => page.evaluate((message) => document.querySelector("iframe")!.contentWindow!.postMessage(message, window.location.origin), message);

test("takes its look and its rest from the page that holds it, and from nobody else", async ({ page }) => {
  const inside = await held(page);
  await tell(page, { type: "rupa:look", look: { palette: "night", pair: "plain" } });
  await expect.poll(() => property(inside, "--scheme")).toBe("dark");
  await ground(inside, "night");
  await tell(page, { type: "rupa:look", look: { palette: "sage", pair: "plain" }, spread: true });
  await expect.poll(() => property(inside, "--scheme")).toBe("light");
  await ground(inside, "sage");

  await tell(page, { type: "rupa:pause", paused: true });
  await expect(inside.locator("html")).toHaveAttribute("data-paused", "");
  await tell(page, { type: "rupa:pause", paused: false });
  await expect(inside.locator("html")).not.toHaveAttribute("data-paused", /.*/);

  // A message the frame sends itself has the right origin and the wrong sender.
  await inside.evaluate(() => window.postMessage({ type: "rupa:look", look: { palette: "night", pair: "plain" } }, window.location.origin));
  await page.waitForTimeout(200);
  await ground(inside, "sage");
});

test("passes on the two keys the theme's page answers, unless the theme is using them", async ({ page }) => {
  const inside = await held(page);
  const keys = () => page.evaluate(() => (window as unknown as { said: { type: string; key?: string }[] }).said.filter((message) => message.type === "rupa:key").map((message) => message.key));
  await inside.locator("h1").click();
  await page.keyboard.press("h");
  await page.keyboard.press("Escape");
  await expect.poll(keys).toEqual(["h", "Escape"]);
  await inside.locator('input[data-part="input"]:not([disabled])').first().click();
  await page.keyboard.press("h");
  await inside.locator('[data-open="add"]').click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  expect(await keys()).toEqual(["h", "Escape"]);
});

test("rests its movement for a visitor who asks for less", async ({ page }) => {
  await withGraphics(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(frame);
  await ready(page);
  await page.waitForTimeout(300);
  const first = await page.screenshot();
  await page.waitForTimeout(600);
  expect((await page.screenshot()).equals(first)).toBe(true);
});

test("says its words stand before its scene does, which waits to be told to build", async ({ page }) => {
  test.slow(); // a scene built in software
  await withGraphics(page);
  await embed(page);
  await expect.poll(() => said(page)).toContain("rupa:words");
  const inside = page.frames()[1];
  // Nothing stands in for the scene that is coming.
  await expect(inside.locator("[data-scene] .still")).toBeHidden();
  await page.waitForTimeout(2000);
  await expect(inside.locator("[data-scene] canvas")).toHaveCount(0);
  expect(await said(page)).not.toContain("rupa:ready");
  await tell(page, { type: "rupa:go" });
  // Built in software, which takes its time.
  await expect(inside.locator("[data-scene] canvas")).toHaveCount(1, { timeout: 60_000 });
  await expect.poll(() => said(page), { timeout: 60_000 }).toContain("rupa:ready");
});
