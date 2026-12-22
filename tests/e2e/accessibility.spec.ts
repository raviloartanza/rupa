import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";

async function serious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter(({ impact }) => impact === "serious" || impact === "critical");
}

for (const [mode, colorScheme] of [["Day", "light"], ["Evening", "dark"]] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("has no serious or critical finding", async ({ page }) => {
      await page.goto("/");
      expect(await serious(page)).toEqual([]);
    });
  });
}

// Both views of every theme, in its default cut and in its first tone of the other kind. Under
// reduced motion, so that no text is measured while it is still on its way in.
for (const theme of themes) {
  const other = theme.baseTones.find((tone) => tone.tone !== theme.baseTones[0].tone);
  for (const view of ["landing", "app"]) {
    for (const base of ["", ...(other ? [other.id] : [])]) {
      test(`${theme.name} ${view} ${base || "default cut"}: has no serious or critical finding`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/frame/${theme.slug}/${view}${base && `?base=${base}`}`);
        await page.waitForLoadState("networkidle");
        expect(await serious(page)).toEqual([]);
        if (view === "app") {
          await page.getByRole("button", { name: "New order" }).click();
          await page.getByRole("button", { name: "Save order" }).click();
          expect(await serious(page)).toEqual([]);
        }
      });
    }
  }
}
