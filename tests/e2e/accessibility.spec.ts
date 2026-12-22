import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";

async function serious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.filter(({ impact }) => impact === "serious" || impact === "critical");
}

for (const [mode, colorScheme] of [["Day", "light"], ["Evening", "dark"]] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("has no serious or critical finding", async ({ page }) => {
      await page.goto("/");
      expect(await serious(page)).toEqual([]);
    });

    test("the page for an unknown address has no serious or critical finding", async ({ page }) => {
      await page.goto("/no-such-page");
      expect(await serious(page)).toEqual([]);
    });
  });
}

// The gallery in its other states, and the first page of every theme.
for (const [mode, colorScheme] of [["Day", "light"], ["Evening", "dark"]] as const) {
  test.describe(mode, () => {
    test.use({ colorScheme });

    test("the wall, an empty rail, and the filters have no serious or critical finding", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.getByRole("button", { name: "Wall" }).click();
      await page.waitForTimeout(200);
      expect(await serious(page)).toEqual([]);
      const open = page.getByRole("button", { name: /^Filters/ });
      if (await open.isVisible()) {
        await open.click();
        await page.waitForTimeout(200);
        expect(await serious(page)).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeHidden();
      }
      await page.getByRole("searchbox", { name: "Search themes" }).fill("no such theme");
      await page.waitForTimeout(200);
      expect(await serious(page)).toEqual([]);
    });

    for (const theme of themes) {
      test(`${theme.name}: its page has no serious or critical finding`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/themes/${theme.slug}`);
        await page.waitForLoadState("networkidle");
        expect(await serious(page)).toEqual([]);
      });
    }
  });
}

// Both views of every theme, in its default cut and in its first tone of the other kind. Under
// reduced motion, so that no text is measured while it is still on its way in.
for (const theme of themes) {
  const other = theme.baseTones.find((tone) => tone.tone !== theme.baseTones[0].tone);
  for (const view of ["landing", "app"]) {
    for (const base of ["", ...(other ? [other.id] : [])]) {
      test(`${theme.name} ${view} ${base || "default cut"}: has no serious or critical finding`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/frame/${theme.slug}/${view}${base && `?base=${base}`}`);
        await page.waitForLoadState("networkidle");
        expect(await serious(page)).toEqual([]);
        if (view === "app") {
          await page.getByRole("button", { name: "New order" }).click();
          await page.getByRole("button", { name: "Save order" }).click();
          expect(await serious(page)).toEqual([]);
        }
      });
    }
  }
}

// DESIGN.md (Accessibility): a touch target is at least 44 px. Measured by what a finger lands on,
// 21 px to each side of a control's middle, so a target may be larger than what is drawn.
function smallTargets(page: Page, scope: string) {
  return page.locator(scope).evaluate((root) =>
    [...root.querySelectorAll("a[href], button, input, select, textarea")]
      .filter((element) => {
        if (!element.checkVisibility()) return false;
        element.scrollIntoView({ block: "center", inline: "center" });
        const { left, top, width, height } = element.getBoundingClientRect();
        return [[-21, 0], [21, 0], [0, -21], [0, 21]].some(([x, y]) => {
          const hit = document.elementFromPoint(left + width / 2 + x, top + height / 2 + y);
          return !hit || !(element.contains(hit) || hit.closest("label")?.contains(element));
        });
      })
      .map((element) => `${element.className} ${element.getAttribute("aria-label") ?? element.textContent}`.trim()),
  );
}

for (const path of ["/", `/themes/${themes[0].slug}`, "/no-such-page"]) {
  test(`${path}: every touch target is at least 44 px`, async ({ page, hasTouch }) => {
    test.skip(!hasTouch, "a mouse is not a finger");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    // Panels that hang outside the window cannot be scrolled to; the wall holds them all.
    if (path === "/") await page.getByRole("button", { name: "Wall" }).click();
    expect(await smallTargets(page, "body")).toEqual([]);
    const open = page.getByRole("button", { name: /^Filters/ });
    if (await open.isVisible()) {
      await open.click();
      await page.waitForTimeout(200);
      expect(await smallTargets(page, "dialog[open]")).toEqual([]);
    }
  });
}

for (const theme of themes) {
  for (const view of ["landing", "app"]) {
    test(`${theme.name} ${view}: every touch target is at least 44 px`, async ({ page, hasTouch }) => {
      test.skip(!hasTouch, "a mouse is not a finger");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/frame/${theme.slug}/${view}`);
      await page.waitForLoadState("networkidle");
      expect(await smallTargets(page, "body")).toEqual([]);
      if (view === "app") {
        await page.getByRole("button", { name: "New order" }).click();
        expect(await smallTargets(page, "dialog[open]")).toEqual([]);
      }
    });
  }
}
