import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";
import { toldApart } from "./pixels";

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

// A state or a level is never told by a colour below 3:1 alone, in either tone and whatever
// accent a visitor picks; a pale yellow is the hardest on a light ground.
for (const theme of themes) {
  const other = theme.baseTones.find((tone) => tone.tone !== theme.baseTones[0].tone);
  for (const query of ["", "?accent=f4c20d", ...(other ? [`?base=${other.id}`] : [])]) {
    test(`${theme.name} ${query || "default cut"}: tells every state and level at 3:1 or more`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/frame/${theme.slug}/app${query}`);
      await page.waitForLoadState("networkidle");

      const tabs = page.locator(".tabs");
      const select = () => tabs.evaluate((list) => [...list.children].forEach((tab, at) => tab.setAttribute("aria-selected", String(at === 2))));
      expect(await toldApart(tabs, select), "the chosen tab").toBeGreaterThan(60);

      const current = page.locator(".app-link[aria-current]");
      const link = page.locator(".app-link").first();
      expect(await toldApart(link, () => current.evaluate((element) => element.removeAttribute("aria-current"))), "the current link").toBeGreaterThan(60);

      const box = page.locator("tbody .check-box").first();
      expect(await toldApart(box, () => box.evaluate((element: HTMLInputElement) => (element.checked = true))), "a ticked box").toBeGreaterThan(60);

      const sorted = page.locator("th[aria-sort]");
      expect(await toldApart(sorted, () => sorted.evaluate((element) => element.removeAttribute("aria-sort"))), "the sorted column").toBeGreaterThan(15);

      const bars = () => page.locator(".chart-bar, .chart-line").evaluateAll((all) => all.forEach((bar) => ((bar as HTMLElement).style.visibility = "hidden")));
      expect(await toldApart(page.locator(".chart"), bars), "the bars").toBeGreaterThan(60);

      await page.getByRole("button", { name: "New order" }).click();
      const repeat = page.locator(".switch");
      const on = () => page.locator(".switch-input").evaluate((element: HTMLInputElement) => (element.checked = true));
      await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      expect(await toldApart(repeat, on), "a switch that is on").toBeGreaterThan(60);
    });
  }
}
