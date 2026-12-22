// The pattern sheet, and taking the fitting away (PRD, FR-18 to FR-20). The text on the
// sheet, the text copied, and the one `npm run prompt` prints are one and the same.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { designDocument } from "../../src/engine/document";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import { defaultSettings } from "../../src/engine/settings";
import type { Pattern, Settings, Theme } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { altered, choose, openRoom, sheet, turnTo } from "./room";

const [first] = themes;
const open = themes.find((theme) => !Object.keys(theme.locks).length)!;

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const onSheet = (page: Page) => sheet(page).locator(".line-text").evaluateAll((lines) => lines.map((line) => line.textContent).join("\n"));
const copy = (page: Page) => page.locator("button.copy-button:visible").last();
const read = (page: Page) => page.getByRole("button", { name: "Read prompt" });

async function copied(page: Page) {
  await copy(page).click();
  await expect(copy(page)).toHaveText("Prompt copied");
  return clipboard(page);
}

const patternOf = async (page: Page, theme: Theme) => (await (await page.request.get(`/patterns/${theme.slug}.json`)).json()) as Pattern;

async function alterAll(page: Page, theme: Theme): Promise<Settings> {
  const settings = altered(theme);
  for (const name of ["base", "type", "corners", "density", "motion"] as const) {
    if (!theme.locks[name]) await choose(page, name, settings[name]);
  }
  return settings;
}

for (const theme of themes) {
  test(`${theme.name}: the sheet, the clipboard, and the prompt command hold one text`, async ({ page }, { project }) => {
    test.skip(project.name !== "laptop", "the text is the same at every size");
    const command = execFileSync("npm", ["run", "--silent", "prompt", "--", theme.slug], { encoding: "utf8" });
    await openRoom(page, `/themes/${theme.slug}`);
    await read(page).click();
    await expect.poll(() => onSheet(page)).toBe(command);
    expect(await copied(page)).toBe(command);

    const settings = await alterAll(page, theme);
    const expected = prompt(await patternOf(page, theme), resolve(theme, settings));
    expect(expected).not.toBe(command);
    await expect.poll(() => onSheet(page)).toBe(expected);
    expect(await copied(page)).toBe(expected);
  });
}

test("the sheet marks the lines the settings changed, and jumps to them", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await read(page).click();
  await expect(sheet(page).getByText("The default cut.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Close the prompt" }).click();
  await choose(page, "density", open.densities[1].id);
  await read(page).click();
  const marked = sheet(page).locator('.line[data-mark="changed"]');
  await expect(marked).not.toHaveCount(0);
  await expect(sheet(page).locator(".changed-count")).toHaveText(new RegExp(`^${await marked.count()} lines? changed by you$`));
  await sheet(page).getByRole("button", { name: "Next change" }).click();
  await expect(marked.first()).toBeInViewport();
  await sheet(page).locator(".pattern-section", { hasText: "Overview" }).click();
  await expect(sheet(page).getByText("## Overview", { exact: true })).toBeInViewport();
  await expect(sheet(page).locator(".pattern-body")).toBeVisible();
});

test("the sheet closes by its button and by Escape, and gives focus back", async ({ page }) => {
  await openRoom(page, `/themes/${first.slug}`);
  await read(page).press("Enter");
  await expect(sheet(page)).toBeVisible();
  // It keeps its heading in the image of the room, and says plainly what it holds.
  await expect(sheet(page).getByRole("heading", { name: "The pattern" })).toBeVisible();
  await expect(sheet(page).getByText("This is your prompt")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
  await expect(read(page)).toBeFocused();
  await read(page).press("Enter");
  await page.getByRole("button", { name: "Close the prompt" }).press("Enter");
  await expect(sheet(page)).toBeHidden();
});

test("a sheet opened again while it is still rolling up stays open", async ({ page }, { project }) => {
  test.skip(project.name !== "laptop", "below the laptop the sheet is modal until it is gone");
  await openRoom(page, `/themes/${first.slug}`);
  await read(page).click();
  await expect(sheet(page)).toBeVisible();
  // Closed, and opened again while it is on its way, with the next frame held up past the
  // end of the closing, as a slow machine holds it: the closing that was taken back would
  // be over in that very frame.
  await read(page).evaluate(async (button: HTMLButtonElement) => {
    const later = (ms: number) => new Promise((done) => setTimeout(done, ms));
    await later(600);
    document.querySelector<HTMLButtonElement>(".pattern-close")!.click();
    await later(100);
    button.click();
    const until = performance.now() + 300;
    while (performance.now() < until);
  });
  await page.waitForTimeout(800);
  await expect(sheet(page)).toBeVisible();
  await expect(sheet(page).locator(".line")).not.toHaveCount(0);
});

test("Copy prompt copies at the press, and says what to do next", async ({ page }) => {
  await openRoom(page, `/themes/${first.slug}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await copy(page).click();
  // On the clipboard while the shears are still going round.
  await expect.poll(() => clipboard(page), { intervals: [20], timeout: 300 }).toContain("# Task");
  await expect(page.getByRole("status").filter({ hasText: "Prompt copied. Paste it into your coding agent." })).toBeVisible();
  await expect(page.locator(".cut")).toHaveCount(0);
});

test("with the sheet closed the shears cut something large enough to be seen, and the button answers again", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await copy(page).click();
  const piece = page.locator(".cut-piece");
  await expect(piece).toHaveCount(1);
  // Beside the frame the whole foot of alterations; on a tablet and a phone what is around the button.
  const beside = page.viewportSize()!.width >= 1024;
  const cut = await piece.evaluate((element: HTMLElement) => [parseFloat(element.style.width), parseFloat(element.style.height)]);
  const box = (await (beside ? page.locator(".alterations .take") : copy(page)).boundingBox())!;
  // With paper around the button, as far as the window has room for it.
  const paper = beside ? 0 : 24;
  for (const [i, side] of [box.width, box.height].entries()) {
    expect(cut[i]).toBeGreaterThanOrEqual(side - 2);
    expect(cut[i]).toBeLessThanOrEqual(side + paper + 2);
  }
  // Pressed again while the first cut may still be running: nothing of it is in the way.
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await copy(page).click({ timeout: 500 });
  await expect.poll(() => clipboard(page)).toContain("# Task");
  // Where frames come very late the cut plays slower, and on a busy machine much slower.
  await expect(page.locator(".cut")).toHaveCount(0, { timeout: 20_000 });
});

test("Download DESIGN.md gives the design document of the fitting", async ({ page }) => {
  await openRoom(page, `/themes/${open.slug}`);
  await choose(page, "type", open.types[1].id);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download DESIGN.md" }).click()]);
  expect(file.suggestedFilename()).toBe("DESIGN.md");
  const expected = designDocument(await patternOf(page, open), resolve(open, { ...defaultSettings(open), type: open.types[1].id }));
  expect(readFileSync(await file.path(), "utf8")).toBe(expected);
});

test("when the clipboard refuses, the whole text is selected for copying by hand", async ({ page }) => {
  await page.addInitScript(() => {
    const refuse = () => Promise.reject(new DOMException("Refused", "NotAllowedError"));
    Object.assign(navigator.clipboard, { writeText: refuse, write: refuse });
  });
  await openRoom(page, `/themes/${first.slug}`);
  await copy(page).click();
  const text = sheet(page).getByRole("textbox", { name: "The whole prompt" });
  await expect(text).toBeFocused();
  const expected = prompt(await patternOf(page, first), resolve(first, defaultSettings(first)));
  await expect(text).toHaveValue(expected);
  expect(await text.evaluate((box: HTMLTextAreaElement) => [box.selectionStart, box.selectionEnd])).toEqual([0, expected.length]);
  await expect(sheet(page).getByText("Your browser would not let us copy. The text is selected:", { exact: false }).first()).toBeVisible();
  await sheet(page).getByRole("button", { name: "Show the lines" }).click();
  await expect(sheet(page).locator(".line")).not.toHaveCount(0);
});

test("a prompt that does not arrive is said, and asked for again", async ({ page }) => {
  let refuse = true;
  await page.route("**/patterns/*.json", (route) => (refuse ? route.abort() : route.continue()));
  await openRoom(page, `/themes/${first.slug}`);
  await copy(page).click();
  await expect(page.getByText("The prompt did not arrive.", { exact: false }).first()).toBeVisible();
  await read(page).click();
  refuse = false;
  await sheet(page).getByRole("button", { name: "Try again" }).click();
  await expect(sheet(page).locator(".line")).not.toHaveCount(0);
});

test("the sheet's and the room's touch targets are at least 44 px", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "a mouse is not a finger");
  await openRoom(page, `/themes/${open.slug}`);
  await turnTo(page, "density");
  await choose(page, "density", open.densities[1].id);
  await read(page).click();
  await page.waitForTimeout(600);
  const small = await sheet(page).evaluate((root) =>
    [...root.querySelectorAll("button")]
      .filter((button) => button.checkVisibility())
      .filter((button) => {
        const { width, height } = button.getBoundingClientRect();
        return width < 44 || height < 44;
      })
      .map((button) => button.getAttribute("aria-label") ?? button.textContent),
  );
  expect(small).toEqual([]);
});
