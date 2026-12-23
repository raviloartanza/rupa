import { expect, test, type Page } from "@playwright/test";
import { formatOklch } from "../../src/engine/colour";
import { resolve } from "../../src/engine/resolve";
import { defaultSettings } from "../../src/engine/settings";
import { themes } from "../../src/themes";

const VIEWS = ["landing", "app"] as const;

/** Errors the page logs and requests that leave the origin, from before it loads. */
function watch(page: Page) {
  const errors: string[] = [];
  const strangers: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.hostname !== "127.0.0.1") strangers.push(request.url());
  });
  return { errors, strangers };
}

const token = (page: Page, name: string) =>
  page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), `--${name}`);

for (const theme of themes) {
  const standard = resolve(theme, defaultSettings(theme));
  const other = theme.baseTones.find((tone) => tone.tone !== theme.baseTones[0].tone) ?? theme.baseTones[1];
  const changed = resolve(theme, { ...defaultSettings(theme), base: other.id, type: theme.types[1].id });

  test.describe(theme.name, () => {
    for (const view of VIEWS) {
      test(`${view}: draws with no error, asks only its own origin, and stays out of search`, async ({ page }) => {
        const seen = watch(page);
        const response = await page.goto(`/frame/${theme.slug}/${view}`);
        expect(response?.status()).toBe(200);
        await page.mouse.move(100, 100);
        await page.waitForLoadState("networkidle");
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
        await expect(page).toHaveTitle(new RegExp(theme.name));
        expect(await token(page, "color-ground")).toBe(standard["color-ground"]);
        expect(seen).toEqual({ errors: [], strangers: [] });
      });

      test(`${view}: never scrolls sideways`, async ({ page }) => {
        await page.goto(`/frame/${theme.slug}/${view}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      });

      // A typeface comes after the first paint. What stands in for it has to take its room.
      test(`${view}: stays put when its typefaces arrive`, async ({ page }) => {
        let release = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route(/\.woff2$/, async (route) => {
          await held;
          await route.continue();
        });
        await page.addInitScript(() => {
          const store = window as unknown as { shifted: number };
          store.shifted = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) store.shifted += (entry as unknown as { value: number }).value;
          }).observe({ type: "layout-shift", buffered: true });
        });
        await page.goto(`/frame/${theme.slug}/${view}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(600); // drawn, in what stands in for its typefaces
        release();
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => (window as unknown as { shifted: number }).shifted)).toBeLessThan(0.03);
      });
    }

    test("takes its settings from the address", async ({ page }) => {
      await page.goto(`/frame/${theme.slug}/landing?base=${other.id}&type=${theme.types[1].id}&accent=2255cc`);
      await expect(page.locator("html")).toHaveAttribute("data-scheme", other.tone);
      await expect.poll(() => token(page, "color-ground")).toBe(changed["color-ground"]);
      expect(await token(page, "font-display")).toBe(changed["font-display"]);
      expect(await token(page, "color-accent")).not.toBe(standard["color-accent"]);
      await expect(page.locator("body")).toBeVisible();
    });

    test("draws the default cut for hostile values in the address", async ({ page }) => {
      const seen = watch(page);
      const hostile = "<img src=x onerror=alert(1)>";
      const query = new URLSearchParams({ accent: "javascript:alert(1)", base: hostile, type: "../../x", corners: "__proto__", density: "constructor", motion: '"}<', extra: hostile });
      await page.goto(`/frame/${theme.slug}/landing?${query}`);
      await expect(page.locator("body")).toBeVisible();
      for (const name of ["color-ground", "color-accent", "font-display", "radius-card", "space-md", "duration-quick"]) {
        expect(await token(page, name), name).toBe(standard[name]);
      }
      await expect(page.locator('img[src="x"]')).toHaveCount(0);
      expect(seen.errors).toEqual([]);
    });

    test("tells its parent when it is drawn, and follows the parent's messages only", async ({ page }) => {
      const seen = watch(page);
      await page.goto("/");
      await page.evaluate(
        (source) =>
          new Promise<void>((ready) => {
            window.addEventListener("message", (event) => {
              if (event.data?.type === "rupa:ready") ready();
            });
            const frame = document.createElement("iframe");
            frame.id = "host";
            frame.src = source;
            const sibling = document.createElement("iframe");
            sibling.name = "sibling";
            document.body.prepend(frame, sibling);
          }),
        `/frame/${theme.slug}/app`,
      );
      const inside = page.frames().find((frame) => frame.url().includes("/frame/"))!;
      const ground = () => inside.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-ground").trim());
      const send = (settings: unknown, type = "rupa:settings") =>
        page.evaluate(
          ([data]) => document.querySelector<HTMLIFrameElement>("#host")!.contentWindow!.postMessage(data, location.origin),
          [{ type, settings }],
        );

      // Another window of the same origin is not the parent.
      await page.frame({ name: "sibling" })!.evaluate((base) => {
        const target = window.parent.document.querySelector<HTMLIFrameElement>("#host")!.contentWindow!;
        target.postMessage({ type: "rupa:settings", settings: { base } }, window.parent.location.origin);
      }, other.id);
      await send({ base: other.id }, "something:else");
      await send("not settings");
      await send(null);
      await send({ base: ["x"], accent: ["a", "b", "c"], motion: { toString: "x" } });
      await page.waitForTimeout(200);
      expect(await ground()).toBe(standard["color-ground"]);

      await send({ ...defaultSettings(theme), base: other.id });
      await expect.poll(ground).toBe(changed["color-ground"]);
      await send({ ...defaultSettings(theme), accent: [0.6, 0.15, 250] });
      await expect.poll(ground).toBe(standard["color-ground"]);
      await expect.poll(() => inside.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim())).not.toBe(standard["color-accent"]);
      expect(seen.errors).toEqual([]);
    });

    test("ignores a settings message from itself when no shell holds it", async ({ page }) => {
      await page.goto(`/frame/${theme.slug}/app`);
      await page.waitForLoadState("networkidle");
      await page.evaluate((base) => window.postMessage({ type: "rupa:settings", settings: { base } }, location.origin), other.id);
      await page.waitForTimeout(200);
      expect(await token(page, "color-ground")).toBe(formatOklch(theme.baseTones[0].colours.ground));
    });

    test("shows the still first, and starts the object at the first input", async ({ page }) => {
      await page.goto(`/frame/${theme.slug}/landing`);
      const stage = page.locator("[data-object]");
      await expect(stage.locator("img")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await expect(stage.locator("canvas")).toHaveCount(0);
      await page.keyboard.press("Tab");
      await expect(stage).toHaveAttribute("data-live", "");
      await expect(stage.locator("canvas")).toBeVisible();
    });

    test("keeps the still without WebGL", async ({ page }) => {
      const seen = watch(page);
      await page.addInitScript(() => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
          return kind.startsWith("webgl") ? null : Reflect.apply(real, this, [kind, ...rest]);
        } as typeof real;
      });
      await page.goto(`/frame/${theme.slug}/landing`);
      await page.keyboard.press("Tab");
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await expect(page.locator("[data-object] img")).toBeVisible();
      await expect(page.locator("[data-object] canvas")).toHaveCount(0);
      expect(seen.errors).toEqual([]);
    });

    test("rests under reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/frame/${theme.slug}/landing`);
      await page.waitForLoadState("networkidle");
      await page.keyboard.press("Tab");
      const stage = page.locator("[data-object]");
      await expect(stage).toHaveAttribute("data-live", "");
      const first = await stage.screenshot({ animations: "allow" });
      await page.waitForTimeout(400);
      expect((await stage.screenshot({ animations: "allow" })).equals(first)).toBe(true);
      expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
    });
  });
}

// The object's library is large: read while a page is still settling, it holds the page from
// its visitor. The scripts a page has asked for that carry it, as they arrive.
function library(page: Page) {
  const arrived: string[] = [];
  page.on("response", async (response) => {
    if (response.url().endsWith(".js") && (await response.text().catch(() => "")).includes("WebGLRenderer")) arrived.push(response.url());
  });
  return arrived;
}

test("the object's library is read once the page has been quiet, and at once at an input", async ({ page, context }) => {
  const quiet = library(page);
  await page.goto(`/frame/${themes[0].slug}/landing`);
  await page.waitForTimeout(2000);
  expect(quiet).toEqual([]);
  await expect.poll(() => quiet.length, { timeout: 10_000 }).toBeGreaterThan(0);

  const other = await context.newPage();
  const pressed = library(other);
  await other.goto(`/frame/${themes[0].slug}/landing`);
  // A key pressed before the page listens is not heard, so it is pressed again. Within less
  // than the quiet, so that only the key can have asked.
  await expect(async () => {
    await other.keyboard.press("Tab");
    expect(pressed.length).toBeGreaterThan(0);
  }).toPass({ timeout: 2500, intervals: [100, 200, 300] });
});
