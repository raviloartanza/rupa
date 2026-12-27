// What has to be read to act, and every sentence, is 14 px or more; 12 px stays for figures
// and for the kinds in a caption (DESIGN.md, Typography).
import { expect, test, type Page } from "@playwright/test";

/** Every text in sight under 14 px that is neither a figure nor a caption's kinds. */
const small = (page: Page) =>
  page.evaluate(() => {
    const faults = new Set<string>();
    const size = (element: Element, pseudo?: string) => parseFloat(getComputedStyle(element, pseudo).fontSize);
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || element.closest(".sr-only")) continue;
      const own =
        element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && ["text", "search"].includes(element.type))
          ? element.value || element.placeholder
          : [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent!.trim()).join("");
      const tip = element.dataset.tip;
      if (tip && size(element, "::after") < 14) faults.add(`the name of ${tip}: ${size(element, "::after")}`);
      if (!own || /^[\d\s%#.,:/+-]*$/.test(own) || element.closest(".kinds, .panel-kinds")) continue;
      if (size(element) < 14) faults.add(`${own.slice(0, 30)}: ${size(element)}`);
    }
    return [...faults];
  });

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;

test("holds its bar, its menus, and its sheets at 14 px or more", async ({ page }) => {
  // The gallery's canvas is drawn without a graphics card in CI, and once outlasted a test's time.
  test.slow();
  await page.addInitScript(() => localStorage.setItem("rupa.seen", "1"));
  await page.goto("/");
  if (!laptop(page)) await page.locator(".nav-small").click();
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "true");
  expect(await small(page)).toEqual([]);
  for (const name of ["Kind", "Mode"]) {
    await page.locator(".navbar").getByRole("button", { name, exact: true }).click();
    await expect.poll(() => small(page), name).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator(":popover-open")).toHaveCount(0);
  }
  await page.locator(".navbar").getByRole("button", { name: "How it works" }).click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await expect.poll(() => small(page)).toEqual([]);
});

test("holds the theme page's controls and what they open at 14 px or more", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refused")) } }));
  await page.goto("/themes/sample-paper");
  await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
  expect(await small(page)).toEqual([]);
  // On a phone the palettes are behind the palette in use.
  const palette = page.getByRole("button", { name: /^Palette/ });
  if (await palette.isVisible()) await palette.click();
  await page.getByRole("button", { name: "Your own colour" }).click();
  await expect(page.getByRole("textbox")).toBeVisible();
  expect(await small(page)).toEqual([]);
  // Every menu that is open closes to Escape, the last first.
  for (let open = await page.locator(":popover-open").count(); open > 0; open--) await page.keyboard.press("Escape");
  await expect(page.locator(":popover-open")).toHaveCount(0);
  await page.getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.locator("dialog.by-hand textarea")).toBeVisible();
  expect(await small(page)).toEqual([]);
});
