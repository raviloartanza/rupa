// Nothing of the shell shows the browser's plain look (STACK.md, Components): no flash of its
// own where a finger taps, no scroll bar or text field as the browser draws them, and a pressed
// state of its own in the flash's place.
import { expect, test, type Page } from "@playwright/test";

const style = (page: Page, selector: string, property: string) =>
  page.locator(selector).first().evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), property);

/** The paint of an element, at rest and while the mouse is down on it. */
async function pressed(page: Page, selector: string) {
  const control = page.locator(selector).first();
  const paint = () => control.evaluate((element) => ((style) => `${style.backgroundColor} ${style.scale} ${style.transform}`)(getComputedStyle(element)));
  await control.hover();
  await page.waitForTimeout(400);
  const hovered = await paint();
  await page.mouse.down();
  await page.waitForTimeout(400);
  const down = await paint();
  await page.mouse.up();
  return down !== hovered;
}

test("leaves no scroll bar and no tap flash to the browser, in the gallery and over a theme", async ({ page }) => {
  for (const path of ["/", "/themes/sample-aurora", "/nothing-here"]) {
    await page.goto(path);
    expect(await style(page, "html", "scrollbar-color"), path).not.toBe("auto");
    expect(await style(page, "body", "-webkit-tap-highlight-color"), path).toBe("rgba(0, 0, 0, 0)");
  }
});

test("draws its text fields itself", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".navbar input[type='search']")).toHaveCSS("appearance", "none");
  await page.goto("/themes/sample-aurora");
  // Waited for, not counted and then read: on a phone the field of the own colour leaves the dock
  // for the palettes' sheet as the page wakes, and what was counted is by then out of the document.
  await expect(page.locator(".own-hex > input")).toHaveCSS("appearance", "none");
  await expect(page.locator(".by-hand textarea")).toHaveCSS("appearance", "none");
});

test("answers a press by itself: a mode, and a typeface pair", async ({ page }) => {
  await page.goto("/themes/sample-aurora");
  await expect(page.locator(".dock")).toBeVisible();
  await page.locator("[popovertarget='pairs']").click();
  await expect(page.locator(".pair").first()).toBeVisible();
  await page.waitForTimeout(600);
  expect(await pressed(page, ".pair:not(:has(:checked))")).toBe(true);
});

// An ink ring against an ink fill is only a button grown by a hair.
test("rings a filled button clear of its fill", async ({ page }) => {
  const clear = async (path: string, name: string) => {
    await page.goto(path);
    const button = page.getByRole(path === "/nothing-here" ? "link" : "button", { name });
    await button.focus();
    expect(await button.evaluate((element) => getComputedStyle(element).outlineOffset), name).toBe("2px");
  };
  await clear("/nothing-here", "Back to the gallery");
  await clear("/themes/sample-aurora", "Copy prompt");
});
