// The journey that matters, in the engines Rupa is not built in (PRD, NFR-07). CI runs this
// file in Firefox and in WebKit, laptop and phone, beside the three Chromium sizes, which
// run it with the rest.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { designDocument } from "../../src/engine/document";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import { defaultSettings } from "../../src/engine/settings";
import type { Pattern, Theme } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { choose, curtain, openRoom, sheet, turnTo, wears } from "./room";

/**
 * A theme with nothing locked, so that every step of the way is open, and one that is quick
 * to draw without a graphics card, as these engines are in CI. It hangs second, so that a
 * phone shows its edge from the start.
 */
const open = themes.find((theme) => theme.slug === "neobrutalism")!;

// The panels of a rail nobody has touched breathe, and so never stand still for a press.
const HUNG = { force: true };

const panel = (page: Page, of: Theme) =>
  page.getByRole("list", { name: "Themes" }).getByRole("link", { name: new RegExp(`^${of.name} `) });
const copy = (page: Page) => page.locator("button.copy-button:visible").last();
const patternOf = async (page: Page, theme: Theme) =>
  (await (await page.request.get(`/patterns/${theme.slug}.json`)).json()) as Pattern;

/** Errors the page or its frame logs, from before it loads. */
function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/**
 * Keeps what the page puts on the clipboard, once the browser has taken it: not every engine
 * lets a test read the clipboard back.
 */
async function hearClipboard(page: Page) {
  // Chromium asks for the grant a visitor's press gives; the other two have no such name.
  if (page.context().browser()!.browserType().name() === "chromium") {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  }
  await page.addInitScript(() => {
    const store = window as unknown as { copied: string[] };
    store.copied = [];
    const clipboard = navigator.clipboard;
    const writeText = clipboard.writeText.bind(clipboard);
    const write = clipboard.write.bind(clipboard);
    clipboard.writeText = (text) => writeText(text).then(() => void store.copied.push(text));
    clipboard.write = (items) =>
      write(items).then(async () => void store.copied.push(await (await items[0].getType("text/plain")).text()));
  });
}
const copied = (page: Page) => page.evaluate(() => (window as unknown as { copied: string[] }).copied.at(-1));

test("from the rail: open a theme, alter it, read, copy, download, and go back", async ({ page }) => {
  const errors = watch(page);
  await hearClipboard(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(panel(page, open)).toBeInViewport();
  await panel(page, open).click(HUNG);
  await expect(page).toHaveURL(`/themes/${open.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");

  await choose(page, "density", open.densities[1].id);
  await choose(page, "base", open.baseTones[1].id);
  const settings = { ...defaultSettings(open), density: open.densities[1].id, base: open.baseTones[1].id };
  await wears(page, open, settings);
  const pattern = await patternOf(page, open);
  const expected = prompt(pattern, resolve(open, settings));

  await page.getByRole("button", { name: "Read prompt" }).click();
  await expect(sheet(page).locator(".line").first()).toBeInViewport();
  await expect(sheet(page).locator('.line[data-mark="changed"]')).not.toHaveCount(0);
  await page.getByRole("button", { name: "Close the prompt" }).click();
  await expect(sheet(page)).toBeHidden();

  await copy(page).click();
  await expect.poll(() => copied(page)).toBe(expected);
  await expect(copy(page)).toHaveText("Prompt copied");

  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download DESIGN.md" }).click()]);
  expect(file.suggestedFilename()).toBe("DESIGN.md");
  expect(readFileSync(await file.path(), "utf8")).toBe(designDocument(pattern, resolve(open, settings)));

  await page.getByRole("link", { name: "Back to the rail" }).click();
  await expect(page).toHaveURL("/");
  await expect(panel(page, open)).toBeInViewport();
  await expect(page.locator("html")).not.toHaveAttribute("data-travel");
  expect(errors).toEqual([]);
});

test("a press before the pattern has arrived still copies it", async ({ page }) => {
  await hearClipboard(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/patterns/*.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(`/themes/${open.slug}`);
  // The page's own script opens the frame: with it there, the button has its answer. The
  // curtain is not waited for: headless WebKit gives no more frames once nothing changes on
  // screen, and with no pointer on the page its last one may not come.
  await expect(page.locator("iframe")).toBeAttached();
  await copy(page).click();
  release();
  await expect(copy(page)).toHaveText("Prompt copied");
  expect(await copied(page)).toContain("# Task");
});

for (const theme of themes) {
  test(`${theme.name}: both views open without an error`, async ({ page }) => {
    const errors = watch(page);
    const ground = resolve(theme, defaultSettings(theme))["color-ground"];
    for (const view of ["landing", "app"]) {
      const response = await page.goto(`/frame/${theme.slug}/${view}`);
      expect(response?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      // The first key starts the theme's object, where it has one to start.
      await page.keyboard.press("Tab");
      const worn = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-ground").trim());
      expect(await worn()).toBe(ground);
      await expect(page.locator("body")).toBeVisible();
      if (view === "app") {
        await page.getByRole("button", { name: "New order" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
      } else {
        await page.waitForTimeout(500);
      }
      expect(errors, view).toEqual([]);
    }
  });
}

test("a browser without View Transitions changes pages, settings, widths, and light all the same", async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => Object.defineProperty(Document.prototype, "startViewTransition", { value: undefined, configurable: true }));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const mode = page.getByRole("button", { name: /^Mode/ });
  if (await mode.isVisible()) {
    await mode.click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", /day|evening/);
  }
  await panel(page, open).click(HUNG);
  await expect(page).toHaveURL(`/themes/${open.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await choose(page, "density", open.densities[1].id);
  await wears(page, open, { ...defaultSettings(open), density: open.densities[1].id });
  await page.getByRole("button", { name: /^(Phone|Laptop) width$/, pressed: false }).click();
  await expect(page.locator(".frame-box")).toHaveAttribute("data-width", page.viewportSize()!.width < 768 ? "laptop" : "phone");
  await page.getByRole("link", { name: "Back to the rail" }).click();
  await expect(page).toHaveURL("/");
  await expect(panel(page, open)).toBeInViewport();
  expect(errors).toEqual([]);
});

test("when the clipboard refuses, the whole text is selected for copying by hand", async ({ page }) => {
  await page.addInitScript(() => {
    const refuse = () => Promise.reject(new DOMException("Refused", "NotAllowedError"));
    Object.assign(navigator.clipboard, { writeText: refuse, write: refuse });
  });
  await openRoom(page, `/themes/${open.slug}`);
  await copy(page).click();
  const text = sheet(page).getByRole("textbox", { name: "The whole prompt" });
  await expect(text).toBeFocused();
  const expected = prompt(await patternOf(page, open), resolve(open, defaultSettings(open)));
  await expect(text).toHaveValue(expected);
  expect(await text.evaluate((box: HTMLTextAreaElement) => [box.selectionStart, box.selectionEnd])).toEqual([0, expected.length]);
});

test("without WebGL the rail stays drawn, a theme keeps its still, and all of it works", async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith("webgl") ? null : Reflect.apply(real, this, [kind, ...rest]);
    } as typeof real;
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.mouse.move(200, 200);
  await page.waitForTimeout(600);
  await expect(page.locator("canvas.rail-scene")).toHaveCount(0);
  await panel(page, open).click(HUNG);
  await expect(page).toHaveURL(`/themes/${open.slug}`);
  await expect(curtain(page)).toHaveAttribute("data-drawn", "");
  await turnTo(page, "density");
  await choose(page, "density", open.densities[1].id);
  const inside = page.frameLocator("iframe");
  await inside.locator("body").press("Tab");
  await expect(inside.locator("[data-object] img")).toBeVisible();
  await expect(inside.locator("[data-object] canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});
