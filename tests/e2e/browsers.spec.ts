// The journey that matters, in the engines Rupa is not built in (PRD, NFR-07). CI runs this
// file in Firefox and in WebKit, laptop and phone, beside the three Chromium sizes, which
// run it with the rest.
import { expect, test } from "@playwright/test";

test("opens the gallery without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
