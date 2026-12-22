import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [mode, colorScheme] of [["Day", "light"], ["Evening", "dark"]] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("has no serious or critical finding", async ({ page }) => {
      await page.goto("/");
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
    });
  });
}
