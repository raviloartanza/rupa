// The studio of Whirligig, Toy World's dashboard: its work is done by the keyboard alone, and each
// step shows on the planet and can be taken back.
import { expect, test } from "@playwright/test";
import { ready } from "./frame-page";

test("places a draft, publishes it, takes it off after asking, and takes that back, by the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/frame/toy-world/dashboard");
  await ready(page);
  const signs = page.locator(".desk .signs");
  const status = page.locator(".desk-note");

  await page.getByRole("region", { name: "Box of drafts" }).getByRole("button", { name: "Shadows at noon" }).press("Enter");
  const where = page.getByRole("combobox", { name: "Where on the planet" });
  await where.focus();
  await page.keyboard.type("The far field");
  await expect(where).toHaveValue("field");
  await expect(signs.locator('[data-pin="field"]')).not.toHaveAttribute("data-built", "true");
  await expect(status).toContainText("A building site");

  await page.getByRole("button", { name: "Publish", exact: true }).press("Enter");
  await expect(signs.locator('[data-pin="field"]')).toHaveAttribute("data-built", "true");
  await expect(status).toContainText("Published");

  await page.getByRole("button", { name: "Take it off" }).first().press("Enter");
  const asked = page.getByRole("dialog", { name: "Take it off the planet?" });
  await expect(asked).toBeVisible();
  // The way that keeps it has the keys first.
  await expect(asked.getByRole("button", { name: "Keep it there" })).toBeFocused();
  await asked.getByRole("button", { name: "Take it off" }).press("Enter");
  await expect(signs.locator('[data-pin="field"]')).toHaveCount(0);

  await status.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(signs.locator('[data-pin="field"]')).toHaveAttribute("data-built", "true");
});

test("finds a lesson in the list and turns to it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/frame/toy-world/dashboard");
  await ready(page);
  await page.getByRole("tab", { name: "Lessons" }).press("Enter");
  const board = page.getByRole("tabpanel", { name: "Lessons" });
  await page.getByRole("searchbox", { name: "Find a lesson" }).fill("sheep");
  await expect(board.locator("tbody tr").filter({ visible: true })).toHaveCount(1);
  await board.getByRole("button", { name: "Count the sheep home" }).press("Enter");
  await expect(page.locator(".desk-sheet").getByRole("textbox").first()).toHaveValue("Count the sheep home");
});

// The box the planet stands in: beside the panel on a wide window, over the sheet on a phone.
test("gives the planet its room", async ({ page }) => {
  await page.goto("/frame/toy-world/dashboard");
  await ready(page);
  const box = (await page.locator("[data-orbit]").boundingBox())!;
  expect(box.width).toBeGreaterThan(Math.min(page.viewportSize()!.width, 400));
  expect(box.y).toBeLessThan(page.viewportSize()!.height / 2);
});

test("tells its planet what stands on it, the drafts as building sites", async ({ page }) => {
  await page.goto("/frame/toy-world/dashboard");
  await ready(page);
  await expect(page.locator("[data-page=dashboard] [data-scene]")).toHaveAttribute("data-stands", /"meadow":\{[^}]*"site":true/);
});
