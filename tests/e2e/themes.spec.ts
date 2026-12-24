// What every theme must hold as the browser shows it, on its own page, the fixture first
// (docs/ARCHITECTURE.md, Testing Strategy). A new theme is tried here without a change.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readValues } from "../../scripts/loop.mts";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { ready, withGraphics } from "./frame-page";

/** Opens the theme's page and returns what went wrong and what was asked for. */
async function open(page: Page, slug: string) {
  const seen = { errors: [] as string[], requests: [] as string[] };
  page.on("pageerror", (error) => seen.errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && !message.text().startsWith("Failed to load resource") && seen.errors.push(message.text()));
  page.on("request", (request) => seen.requests.push(request.url()));
  await page.goto(`/frame/${slug}`);
  await ready(page);
  return seen;
}

for (const { slug, name, loop } of [fixture, ...themes]) {
  test.describe(name, () => {
    test("has nothing serious for axe to find, asks no other party, and logs no error", async ({ page, baseURL }) => {
      const seen = await open(page, slug);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(" ")}`)).toEqual([]);
      expect(seen.requests.filter((url) => !url.startsWith(baseURL!) && !/^(data|blob):/.test(url))).toEqual([]);
      expect(seen.errors).toEqual([]);
    });

    test("has every value its preview's loop moves", async ({ page }) => {
      await open(page, slug);
      const now = await page.evaluate(readValues, loop.values);
      expect(now.filter((value) => !Number.isFinite(value))).toEqual([]);
    });

    test("stands whole where WebGL is off", async ({ page }) => {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          return type.startsWith("webgl") ? null : (get as (...args: unknown[]) => unknown).call(this, type, ...rest);
        } as typeof get;
      });
      const seen = await open(page, slug);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(seen.errors).toEqual([]);
    });

    test("keeps its scene whole when its files are refused", async ({ page }) => {
      // The one test here that draws the scene, in software: a rich one takes longer than most.
      test.slow();
      await withGraphics(page);
      await page.route(`**/files/${slug}/*`, (route) => route.abort());
      const seen = await open(page, slug);
      // A theme without a scene has no place for one.
      const places = await page.locator("[data-scene]").count();
      await expect(page.locator("[data-scene] canvas")).toHaveCount(places);
      expect(seen.errors).toEqual([]);
    });

    test("moves nothing endlessly for a visitor who asks for less motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, slug);
      const endless = () =>
        page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running" && animation.effect?.getTiming().iterations === Infinity).length);
      await expect.poll(endless).toBe(0);
    });

    test("gives every control 44 px to touch on a phone", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 600, "a phone's rule");
      await open(page, slug);
      const small = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden]), select, textarea, summary")]
          // A link among words is as tall as they are.
          .filter((control) => !(control.matches("a") && getComputedStyle(control).display === "inline"))
          // A state shown in a guide is a picture of a control.
          .filter((control) => !control.closest("[inert]"))
          // A box or a radio is touched by its label.
          .map((control) => (control.matches("[type=checkbox], [type=radio]") ? (control.closest("label") ?? control) : control))
          .filter((control) => control.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
          .map((control) => ({ control: control.outerHTML.slice(0, 80), ...control.getBoundingClientRect().toJSON() }))
          .filter((box) => box.width > 0 && (box.width < 43.5 || box.height < 43.5))
          .map(({ control, width, height }) => `${control} ${width}x${height}`),
      );
      expect(small).toEqual([]);
    });
  });
}
