// The shell's icons (DESIGN.md, Icons): Rupa's own, each answering its button in its own
// geometry, and none of a package's.
import { expect, test, type Page } from "@playwright/test";
import { openBar } from "./gallery-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;
/** What an icon's parts are changing right now, by CSS. */
const moving = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((icon) => icon.getAnimations({ subtree: true }).map((one) => (one as CSSTransition).transitionProperty).sort());

test("the pause closes up into play, and the die turns by one face", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  const pause = page.locator(".navbar").getByRole("button", { name: /^(Pause|Play) previews$/ });
  const sign = pause.locator("svg[data-icon='play-pause']");
  await expect(sign).toHaveAttribute("data-state", "pause");
  await pause.click();
  await expect(sign).toHaveAttribute("data-state", "play");
  await expect(pause.locator("[data-part='play']")).toHaveCSS("opacity", "1");
  await expect(pause.locator("[data-part='left']")).toHaveCSS("opacity", "0");

  const pick = page.getByRole("button", { name: "Pick for me" });
  await expect(pick.locator("svg[data-icon='pick']")).toHaveCSS("rotate", "0deg");
  await pick.click();
  await expect(pick.locator("svg[data-icon='pick']")).toHaveCSS("rotate", "90deg");
});

test("moves its parts on the press, and not where less motion is asked for", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  const pause = page.locator(".navbar").getByRole("button", { name: /^(Pause|Play) previews$/ });
  await pause.click();
  await expect.poll(() => moving(page, ".navbar svg[data-icon='play-pause']")).toContain("translate");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await openBar(page);
  await pause.click();
  expect(await moving(page, ".navbar svg[data-icon='play-pause']")).toEqual([]);
});

test("draws every icon of the gallery and of a theme's page itself", async ({ page }) => {
  for (const address of ["/", "/themes/kinetic-type"]) {
    await page.goto(address);
    await expect(page.locator(address === "/" ? ".navbar svg[data-icon]" : ".dock svg[data-icon]").first()).toBeAttached();
    expect(await page.locator("svg.lucide").count(), address).toBe(0);
    // Each svg of the shell is one of the family, or one of the drawings of "How it works".
    expect(await page.locator("body svg:not([data-icon], [data-drawing])").count(), address).toBe(0);
  }
});

test("ticks the copy's sheet once the prompt is on the clipboard", async ({ page, context }) => {
  test.skip(!laptop(page), "one window of it is enough");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/themes/kinetic-type");
  const copy = page.getByRole("button", { name: "Copy prompt" });
  const sign = page.locator(".action.copy svg[data-icon='copy-sign']");
  await expect(sign).toHaveAttribute("data-state", "ready");
  await copy.click();
  await expect(sign).toHaveAttribute("data-state", "copied");
  await expect(sign.locator("[data-part='ticked']")).toHaveCSS("opacity", "1");
});
