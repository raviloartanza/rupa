import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";

// The app screen works in every theme: what a theme's styles hide or cover would show here.
for (const theme of themes) {
  test.describe(theme.name, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/frame/${theme.slug}/app`);
      await page.waitForLoadState("networkidle");
    });

    test("gives the work most of the screen, whatever stands beside it", async ({ page }) => {
      const main = (await page.locator(".app-main").boundingBox())!;
      expect(main.width).toBeGreaterThan(page.viewportSize()!.width * 0.6);
    });

    test("keeps every field of the dialog inside its form", async ({ page }) => {
      await page.getByRole("button", { name: "New order" }).click();
      const outside = await page.getByRole("dialog").evaluate((dialog) => {
        const form = dialog.querySelector(".dialog-form")!.getBoundingClientRect();
        return [...dialog.querySelectorAll("input, select, textarea, button")]
          .filter((element) => element.getBoundingClientRect().right > form.right + 1)
          .map((element) => element.id || element.textContent);
      });
      expect(outside).toEqual([]);
    });

    test("searches, sorts, and selects the orders", async ({ page }) => {
      const rows = page.locator("#list-orders tbody tr");
      await expect(rows).toHaveCount(10);
      await page.getByRole("button", { name: /^Total/ }).click();
      await expect(page.getByRole("columnheader", { name: /^Total/ })).toHaveAttribute("aria-sort", /ascending|descending/);
      await rows.first().getByRole("checkbox").check();
      await expect(page.getByText("1 selected")).toBeVisible();
      await page.getByRole("searchbox", { name: "Search orders" }).fill("zzz");
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText("No order");
    });

    test("leads from the Returns tab to an empty state and back", async ({ page }) => {
      await page.getByRole("tab", { name: "Returns" }).click();
      await expect(page.getByRole("heading", { name: "No returns this week" })).toBeVisible();
      await page.locator("#list-returns button").click();
      await expect(page.locator("#list-orders tbody tr")).toHaveCount(10);
    });

    test("shows the error of the dialog, then saves the order and says so", async ({ page }) => {
      await page.getByRole("button", { name: "New order" }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Save order" }).click();
      await expect(dialog.getByText("Add who the order is for.")).toBeVisible();
      await dialog.getByLabel("Customer").fill("Harbour Bakery");
      await dialog.getByRole("button", { name: "Save order" }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("status")).toContainText("saved for Harbour Bakery");
      await expect(page.locator("#list-orders tbody tr")).toHaveCount(11);
    });
  });
}
