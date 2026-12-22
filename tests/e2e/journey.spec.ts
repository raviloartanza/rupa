// From the rail to a copied, altered prompt: by keyboard alone, by touch alone, with
// reduced motion, and without WebGL; and the fitting room's effects as they run.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import { defaultSettings } from "../../src/engine/settings";
import type { Pattern, Settings, Theme } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { choose, curtain, openRoom, radio, turnTo } from "./room";

/** A theme with nothing locked, so that every step of the way is open. */
const theme = themes.find((each) => !Object.keys(each.locks).length)!;

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const panel = (page: Page, of: Theme) =>
  page.getByRole("list", { name: "Themes" }).getByRole("link", { name: new RegExp(`^${of.name} `) });
const copy = (page: Page) => page.locator("button.copy-button:visible").last();
// The panels of a rail nobody has touched breathe, and so never stand still for a press.
const HUNG = { force: true };

async function holds(page: Page, settings: Settings) {
  const pattern = (await (await page.request.get(`/patterns/${theme.slug}.json`)).json()) as Pattern;
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(prompt(pattern, resolve(theme, settings)));
}

async function gallery(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

/** Presses Tab, as a visitor would, until what is looked for has focus. */
async function tabTo(page: Page, target: Locator, back = false) {
  for (let press = 0; press < 80; press++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press(back ? "Shift+Tab" : "Tab");
  }
  await expect(target).toBeFocused();
}

/** Alters two settings and copies, pressing as `press` does. */
async function fitAndCopy(page: Page) {
  await choose(page, "density", theme.densities[1].id);
  await choose(page, "base", theme.baseTones[1].id);
  await copy(page).click();
  await holds(page, { ...defaultSettings(theme), density: theme.densities[1].id, base: theme.baseTones[1].id });
}

test("by keyboard alone", async ({ page }) => {
  await gallery(page);
  await tabTo(page, panel(page, theme));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/themes/${theme.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");

  const tab = page.getByRole("tab", { name: /^Accent/ });
  const tabbed = await tab.isVisible();
  if (tabbed) {
    await tabTo(page, tab);
    // Along the tabs by arrows, to corners.
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  }
  await tabTo(page, radio(page, "corners", theme.corners[0].id));
  await page.keyboard.press("ArrowRight");
  await expect(radio(page, "corners", theme.corners[1].id)).toBeChecked();

  await tabTo(page, copy(page));
  await page.keyboard.press("Enter");
  await holds(page, { ...defaultSettings(theme), corners: theme.corners[1].id });
});

test("by touch alone", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "a mouse is not a finger");
  await gallery(page);
  await panel(page, theme).tap(HUNG);
  await expect(page).toHaveURL(`/themes/${theme.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await turnTo(page, "density");
  await radio(page, "density", theme.densities[1].id).tap();
  await turnTo(page, "base");
  await radio(page, "base", theme.baseTones[1].id).tap();
  await copy(page).tap();
  await holds(page, { ...defaultSettings(theme), density: theme.densities[1].id, base: theme.baseTones[1].id });
});

test("with reduced motion, without travel, curtain, or shears", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gallery(page);
  await panel(page, theme).click(HUNG);
  await expect(page).toHaveURL(`/themes/${theme.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await expect(curtain(page).locator(".pleat").first()).toHaveCSS("transform", "none");
  await fitAndCopy(page);
  await expect(page.locator(".cut")).toHaveCount(0);
});

test("without WebGL", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
      return kind.startsWith("webgl") ? null : context.call(this, kind, options);
    } as typeof context;
  });
  await gallery(page);
  await panel(page, theme).click(HUNG);
  await expect(page).toHaveURL(`/themes/${theme.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await fitAndCopy(page);
  expect(errors).toEqual([]);
});

test("the panel leaves its clips, travels into the room, and hangs itself up again", async ({ page }) => {
  await gallery(page);
  await panel(page, theme).click(HUNG);
  // Off its clips before it travels.
  await expect(page.locator(`.hung[data-slug="${theme.slug}"]`)).toHaveAttribute("data-lifted", "");
  await expect(page).toHaveURL(`/themes/${theme.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await page.getByRole("link", { name: "Back to the rail" }).click();
  await expect(page).toHaveURL("/");
  await expect(panel(page, theme)).toBeInViewport();
  await expect(page.locator(".hung[data-lifted]")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-travel");
});

test("a press on the way goes straight there", async ({ page }) => {
  await gallery(page);
  await panel(page, theme).click(HUNG);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(`/themes/${theme.slug}`, { timeout: 2000 });
});

test("the curtain closes on a change of view and opens on the new one", async ({ page }) => {
  await openRoom(page, `/themes/${theme.slug}`);
  await page.getByRole("button", { name: "App screen" }).click();
  await expect(curtain(page)).not.toHaveAttribute("data-drawn");
  await expect(page.locator("iframe")).toHaveAttribute("src", `/frame/${theme.slug}/app`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  // Changed back and forth before it closes, it ends on the last asked for.
  await page.getByRole("button", { name: "Landing" }).click();
  await page.getByRole("button", { name: "App screen" }).click();
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await expect(page.locator("iframe")).toHaveAttribute("src", `/frame/${theme.slug}/app`);
});

test("a chalk line runs across the frame as a setting changes", async ({ page }) => {
  await openRoom(page, `/themes/${theme.slug}`);
  await turnTo(page, "density");
  const ran = page.evaluate(
    () =>
      new Promise<boolean>((done) => {
        const look = () => {
          const passing = document.getAnimations().some((animation) => {
            const effect = animation.effect as KeyframeEffect;
            return effect.pseudoElement?.includes("(chalk)") || (effect.target as Element | null)?.className === "pass-line";
          });
          if (passing) done(true);
          else requestAnimationFrame(look);
        };
        look();
        setTimeout(() => done(false), 4000);
      }),
  );
  await choose(page, "density", theme.densities[1].id);
  expect(await ran).toBe(true);
  // And leaves the page as it found it.
  await expect(page.locator("html")).not.toHaveAttribute("data-pass");
});
