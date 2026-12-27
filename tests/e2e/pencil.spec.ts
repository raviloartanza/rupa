// A theme the visitor has changed the look of wears a small pencil beside its name (DESIGN.md,
// Panel): in the canvas and in the flat page, without a box, heard as "Changed by you", and
// gone as soon as the default look is back.
import { expect, test, type Page } from "@playwright/test";
import { openCanvas, SLOW, still } from "./gallery-page";

const link = (page: Page) => page.locator('.themes a[data-slug="sample-aurora"]');
const caption = (page: Page) => page.locator('[data-slug="sample-aurora"][data-shown]:not(a)');
/** A look of the visitor's own, kept once. */
const changed = { "rupa.seen": "1", "rupa.look.sample-aurora": "palette=chalk" };

test("stands beside the name in the flat page, 14 px, without a box, and is heard", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rupa.look.sample-aurora", "palette=chalk"));
  await page.goto("/");
  const pencil = link(page).locator("svg[data-icon='pencil']");
  await expect(pencil).toBeVisible();
  expect(await pencil.evaluate((icon) => [icon.getAttribute("width"), getComputedStyle(icon).color === getComputedStyle(icon.closest(".panel-name")!).color, getComputedStyle(icon.parentElement!).borderTopWidth])).toEqual(["14", true, "0px"]);
  await expect(link(page)).toHaveAccessibleName(/Changed by you/);
  await expect(page.locator(".themes svg[data-icon='pencil']")).toHaveCount(1);
  await expect(page.getByText("Yours", { exact: true })).toHaveCount(0);
});

test("stands under the canvas's panel, and goes at once on coming back with the default look", async ({ page }) => {
  test.setTimeout(180_000);
  await openCanvas(page, { storage: changed });
  await still(page);
  const pencil = caption(page).locator("svg[data-icon='pencil']");
  await expect(pencil).toBeVisible();
  const [name, sign] = [await caption(page).getByText("Northlight", { exact: true }).boundingBox(), (await pencil.boundingBox())!];
  expect(Math.round(sign.width)).toBe(14);
  expect(sign.x).toBeGreaterThan(name!.x + name!.width);
  expect(Math.abs(sign.y + sign.height / 2 - (name!.y + name!.height / 2))).toBeLessThan(3);

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
  await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
  await page.getByRole("button", { name: "Default look" }).click();
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  await expect(caption(page)).toBeVisible(SLOW);
  await expect(caption(page).locator("svg[data-icon='pencil']")).toBeHidden();
  await expect(link(page)).not.toHaveAccessibleName(/Changed by you/);
});
