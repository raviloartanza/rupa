// The skeleton of a guide as the browser shows it, on every theme's page, the fixture first
// (docs/PRD.md, The theme).
import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { ready } from "./frame-page";

for (const { slug, name } of [fixture, ...themes]) {
  test.describe(`${name}, its guide`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/frame/${slug}`);
      await ready(page);
    });

    test("goes where its contents say, by the keyboard, and marks the place", async ({ page }) => {
      const link = page.getByRole("navigation", { name: "Contents of the guide" }).getByRole("link", { name: "Tooltip" });
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#guide-tooltip h3")).toBeInViewport();
      await expect(link).toHaveAttribute("aria-current", "location");
      await expect(link).toBeInViewport();
    });

    // Rooms out of sight are only estimated in height, and are drawn on the way past: a jump
    // must come to rest at its room, not where the room was when the jump set off.
    test("comes to a room from the page's end", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      /** The place the page comes to rest at: unmoved for a whole second. */
      const rest = () =>
        page.evaluate(
          () =>
            new Promise<number>((done) => {
              let last = -1, still = 0;
              const look = setInterval(() => {
                still = scrollY === last ? still + 1 : 0;
                last = scrollY;
                if (still === 10) done((clearInterval(look), last));
              }, 100);
            }),
        );
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const end = await rest();
      await page.getByRole("navigation", { name: "Contents of the guide" }).getByRole("link", { name: "Typography" }).evaluate((link: HTMLAnchorElement) => link.click());
      await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(end);
      await rest();
      const off = await page.locator("#guide-typography").evaluate((room) => room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop));
      expect(Math.abs(off)).toBeLessThan(4);
    });

    test("opens at the room its address names", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("about:blank");
      await page.goto(`/frame/${slug}#guide-tooltip`);
      await ready(page);
      await page.waitForTimeout(3000); // any scroll the load set off has ended
      const off = await page.locator("#guide-tooltip").evaluate((room) => room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop));
      expect(Math.abs(off)).toBeLessThan(4);
    });

    test("plays a motion again on the large example", async ({ page }) => {
      const room = page.locator("#guide-button");
      const moved = room.locator(".room-stage [data-state]");
      await room.getByRole("button", { name: "Play again" }).click();
      await expect(moved.first()).toBeAttached();
      await expect(moved).toHaveCount(0);
    });

    test("shows the figures of the look in force", async ({ page }) => {
      await page.locator("html").evaluate((root) => root.style.setProperty("--space-md", "21px"));
      await expect(page.locator('#guide-spacing [data-token="space-md"]')).toHaveText("21px");
    });

    test("never scrolls sideways", async ({ page }) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}
