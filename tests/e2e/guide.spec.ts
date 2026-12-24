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
