// The journey that matters, in the engines Rupa is not built in (PRD, NFR-07). CI runs this
// file in Firefox and in WebKit, laptop and phone, beside the three Chromium sizes, which
// run it with the rest.
import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";

test("opens the gallery without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test("opens a theme, changes its palette, and gives its prompt and its design document", async ({ page, context, browserName }) => {
  // These engines draw without a graphics card in CI, and slowly.
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/themes/fixture");
  const inside = page.frameLocator("iframe");
  await expect(inside.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });

  const dock = page.getByRole("group", { name: "Theme dock" });
  const narrow = page.viewportSize()!.width < 600;
  if (narrow) await dock.getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name: "Night", exact: true }).check();
  if (narrow) await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/palette=night/);
  await expect.poll(() => inside.locator("html").evaluate((root) => getComputedStyle(root).getPropertyValue("--scheme").trim())).toBe("dark");

  // An engine that refuses the clipboard gets the prompt in a sheet, to copy by hand.
  await dock.getByRole("button", { name: "Copy prompt" }).click();
  const sheet = page.getByRole("dialog", { name: "Copy it by hand" });
  await expect(page.getByRole("status").getByText("Prompt copied.").or(sheet)).toBeVisible();
  if (await sheet.isVisible()) await page.keyboard.press("Escape");

  if (narrow) await dock.getByRole("button", { name: "More" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download DESIGN.md" }).click();
  expect((await download).suggestedFilename()).toBe("DESIGN.md");
  expect(errors).toEqual([]);
});

for (const { slug, name } of [fixture, ...themes]) {
  test(`draws the page of ${name} without an error`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/frame/${slug}`);
    await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
