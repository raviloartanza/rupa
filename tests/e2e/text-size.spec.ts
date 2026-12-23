// The fitting room, its prompt, Not found, and the gallery at a large default text size, which is the
// browser's setting and not its zoom, and at twice the zoom: every control lies inside the
// window and covers no other (DESIGN.md, Accessibility).
import { expect, test, type Page } from "@playwright/test";
import type { SettingName } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { dye, openRoom, sheet, TITLES, turnTo } from "./room";

/** A theme with a lock, so that the sewn-shut setting is measured with the rest. */
const locked = themes.find((theme) => theme.locks.corners)!;
const SETTINGS = Object.keys(TITLES) as SettingName[];

type Size = [width: number, height: number];
const SIZES: Record<string, Size[]> = {
  phone: [[320, 640], [390, 844]],
  tablet: [[820, 1180]],
  laptop: [[1366, 768], [1440, 900]],
};

/** The browser's default text size, which `rem` and the queries written in it follow. */
async function textSize(page: Page, percent: number) {
  const session = await page.context().newCDPSession(page);
  await session.send("Page.enable");
  await session.send("Page.setFontSizes", {
    fontSizes: { standard: Math.round((16 * percent) / 100), fixed: Math.round((13 * percent) / 100) },
  });
}

/**
 * What is wrong with the controls on the screen, or on the sheet where one lies over it: one
 * past a side, one under another, or words out of their button. With `foot`, the bar and
 * what takes the pattern away must also be above the window's lower edge without scrolling.
 */
const faults = (page: Page, width: number, foot: boolean) =>
  page.evaluate(
    ([width, foot]) => {
      const over: ParentNode = document.querySelector("dialog:modal") ?? document;
      const name = (el: Element) =>
        `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 24)}"`;
      const controls = [...over.querySelectorAll<HTMLElement>("a[href], button, input, textarea, summary, [tabindex='0']")].filter(
        (el) =>
          el.getClientRects().length && el.offsetWidth > 1 && getComputedStyle(el).visibility !== "hidden" && !el.closest("[inert], nextjs-portal"),
      );
      // What can be seen of each: what a scrolling box has drawn out of sight covers nothing.
      const seen = controls.map((el) => {
        let { left, top, right, bottom } = el.getBoundingClientRect();
        for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
          const { overflowX, overflowY } = getComputedStyle(box);
          const edge = box.getBoundingClientRect();
          if (overflowX !== "visible") {
            left = Math.max(left, edge.left);
            right = Math.min(right, edge.right);
          }
          if (overflowY !== "visible") {
            top = Math.max(top, edge.top);
            bottom = Math.min(bottom, edge.bottom);
          }
        }
        return { el, left, top, right, bottom };
      });
      const found: string[] = [];
      // A touch screen's page grows with what runs off it, so it is measured against the screen.
      if (document.documentElement.scrollWidth > width) found.push(`the page is ${document.documentElement.scrollWidth} px wide`);
      for (const el of controls) {
        const box = el.getBoundingClientRect();
        // The sheet's sections are a list of their own, drawn along at every size.
        if (!el.matches(".pattern-section") && (box.left < -1 || box.right > width + 1)) found.push(`past a side: ${name(el)}`);
        if (foot && el.matches(".room-bar *, .take button") && box.bottom > innerHeight + 1) found.push(`below the window: ${name(el)}`);
        if (getComputedStyle(el).overflowY === "auto") continue;
        const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = words.nextNode(); node; node = words.nextNode()) {
          const host = node.parentElement!;
          if (!node.textContent!.trim() || getComputedStyle(host).fontSize === "0px" || host.getBoundingClientRect().width <= 1) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const out = [...range.getClientRects()].some(
            (line) => line.left < box.left - 1.5 || line.right > box.right + 1.5 || line.top < box.top - 4 || line.bottom > box.bottom + 4,
          );
          if (out) found.push(`words out of ${name(el)}`);
        }
      }
      seen.forEach((a, i) =>
        seen.slice(i + 1).forEach((b) => {
          if (a.el.contains(b.el) || b.el.contains(a.el)) return;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5) {
            found.push(`${name(a.el)} lies over ${name(b.el)}`);
          }
        }),
      );
      return found;
    },
    [width, foot] as const,
  );

/** Each setting in turn, brought into sight: a phone holds one at a time behind its tab. */
async function everySetting(page: Page, width: number, foot: boolean, at: string) {
  for (const name of SETTINGS) {
    await turnTo(page, name);
    await page.locator(`#setting-${name}`).evaluate((setting) => setting.scrollIntoView({ block: "nearest" }));
    await expect.poll(() => faults(page, width, foot), `${at}, ${name}`).toEqual([]);
  }
}

for (const percent of [150, 200]) {
  test(`at ${percent}% text, every control of the room lies inside the window and covers no other`, async ({ page }, { project }) => {
    test.slow();
    await textSize(page, percent);
    for (const [width, height] of SIZES[project.name]) {
      const at = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await openRoom(page, `/themes/${locked.slug}`);
      await everySetting(page, width, true, at);

      // The main button is the plainest: more of it than of any beside it.
      const [main, ...others] = await page
        .locator(".take button:visible")
        .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width * el.getBoundingClientRect().height));
      expect(main, at).toBeGreaterThan(Math.max(...others));

      await page.getByRole("button", { name: "Read prompt" }).click();
      await expect(sheet(page).locator(".line").first()).toBeVisible();
      await expect.poll(() => faults(page, width, true), `${at}, the prompt`).toEqual([]);

      await page.goto("/no-such-page");
      await page.waitForLoadState("networkidle");
      await expect.poll(() => faults(page, width, false), `${at}, Not found`).toEqual([]);
    }
  });
}

// The window is low there, so the room scrolls, and the foot is at its end (DESIGN.md).
test("at twice the zoom, every control of the room lies inside the window and covers no other", async ({ page }, { project }) => {
  test.skip(project.name !== "laptop", "a laptop's screen, halved");
  for (const [width, height] of [[720, 450], [683, 384]]) {
    await page.setViewportSize({ width, height });
    await openRoom(page, `/themes/${locked.slug}`);
    await everySetting(page, width, false, `${width}x${height}`);
  }
});

// The rail hangs under the headline and its tape, however tall a large text size makes them.
for (const percent of [150, 200]) {
  test(`at ${percent}% text, the gallery's headline ends above the rail`, async ({ page }, { project }) => {
    test.skip(project.name === "phone", "there the rail always follows the headline");
    await textSize(page, percent);
    for (const [width, height] of [...SIZES[project.name], ...(project.name === "tablet" ? [[768, 1024] as Size] : [[1024, 768] as Size])]) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const edge = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
              const written = Math.max(...[".display-line", ".tape-case", ".tape-window"].map((selector) => edge(selector).bottom));
              return Math.round(Math.min(edge(".rail-line").top, edge(".hung .hanger").top) - written);
            }),
          `${width}x${height}`,
        )
        .toBeGreaterThanOrEqual(0);
    }
  });
}

// What makes room for large text moves nothing at the usual size (DESIGN.md, Layout:
// Fitting room).
test.describe("at the usual text size", () => {
  const boxes = (page: Page, selector: string) =>
    page.locator(selector).evaluateAll((all) =>
      all.map((el) => {
        const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
        return { left, top, right, bottom, width, height };
      }),
    );

  test("beside the frame the foot says its three buttons in words, in one row", async ({ page }, { project }) => {
    test.skip(project.name !== "laptop", "the foot beside the frame");
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 800], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      await openRoom(page, `/themes/${locked.slug}`);
      for (const words of ["Read prompt", "Download DESIGN.md", "Copy link"]) {
        await expect(page.locator(".alterations .take-label", { hasText: words }), `${width}x${height}`).toBeVisible();
      }
      const found = await page.locator(".alterations .take-beside .button").evaluateAll((all) =>
        all.map((button) => {
          const own = button.getBoundingClientRect();
          const foot = button.closest(".take")!.getBoundingClientRect();
          const words = button.querySelector(".take-label")!;
          const written = words.getBoundingClientRect();
          return {
            top: Math.round(own.top),
            // Whole: on one line, within its button, and the button within the foot.
            whole:
              words.getClientRects().length === 1 &&
              written.left >= own.left && written.right <= own.right && written.top >= own.top && written.bottom <= own.bottom &&
              own.left >= foot.left && own.right <= foot.right,
          };
        }),
      );
      expect(new Set(found.map((button) => button.top)).size, `${width}x${height}`).toBe(1);
      expect(found.filter((button) => !button.whole), `${width}x${height}`).toEqual([]);
    }
  });

  test("the bar is 56 px, with its switches and words as drawn", async ({ page }, { project }) => {
    test.skip(project.name === "phone", "there the bar takes two rows");
    await openRoom(page, `/themes/${locked.slug}`);
    expect((await boxes(page, ".room-bar"))[0].height).toBe(56);
    if (project.name === "tablet") {
      expect((await boxes(page, ".alterations .copy-button"))[0].height).toBe(44);
      return;
    }
    expect((await boxes(page, ".room-bar .switch-option")).map((option) => option.height)).toEqual([36, 36, 36, 36]);
    for (const [width, fullSize, mood] of [[1280, true, true], [1279, false, true], [1024, false, true], [1000, false, false]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await expect(page.locator(".room-full .bar-label"), `${width}`).toBeVisible({ visible: fullSize });
      await expect(page.locator(".room-name p"), `${width}`).toBeVisible({ visible: mood });
    }
  });

  test("a phone keeps its six tabs in one row, and its bar in two where it can", async ({ page }, { project }) => {
    test.skip(project.name !== "phone", "a phone's room");
    for (const [width, height] of [[320, 640], [360, 740], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await openRoom(page, `/themes/${locked.slug}`);
      expect(new Set((await boxes(page, ".setting-tab")).map((tab) => tab.top)).size, `${width}`).toBe(1);
      // At 320 px the bar's controls do not fit two rows without one leaving the screen.
      const full = (await boxes(page, ".room-bar .room-full"))[0];
      const back = (await boxes(page, ".room-bar .room-back"))[0];
      expect(full.right, `${width}`).toBeLessThanOrEqual(width);
      if (width > 320) expect(full.top - back.top, `${width}`).toBeLessThan(60);
    }
  });

  test("a phone's sheet and foot keep what they said, and where", async ({ page }, { project }) => {
    test.skip(project.name !== "phone", "a phone's room");
    // On its side, a phone still says what to do next.
    await page.setViewportSize({ width: 667, height: 331 });
    await openRoom(page, `/themes/${locked.slug}`);
    expect((await boxes(page, ".alterations .take-said"))[0].height).toBeGreaterThan(1);

    await page.setViewportSize({ width: 320, height: 640 });
    await openRoom(page, `/themes/${locked.slug}`);
    await dye(page, "#2266cc");
    const [tabs, reset] = await Promise.all([boxes(page, ".setting-tabs"), boxes(page, ".reset-all")]);
    expect(Math.round(reset[0].top - tabs[0].bottom)).toBe(3);

    await page.getByRole("button", { name: "Read prompt" }).click();
    await expect(sheet(page).locator(".line").first()).toBeVisible();
    const [title, measure] = await Promise.all([boxes(page, ".pattern-title"), boxes(page, ".pattern-measure")]);
    expect(measure[0].left).toBeGreaterThan(title[0].right);
  });
});
