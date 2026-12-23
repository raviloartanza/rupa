// The fitting room, its prompt, Not found, and the gallery at a large default text size, which is the
// browser's setting and not its zoom, and at twice the zoom: every control lies inside the
// window and covers no other (DESIGN.md, Accessibility).
import { expect, test, type Page } from "@playwright/test";
import type { SettingName } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { openRoom, sheet, TITLES, turnTo } from "./room";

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
