// Kinetic Type's script where a stranger's project found it wrong: the bar of a row, a name of two
// words, a word read while its page is still growing into place, and a menu at the window's edge.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

const poster = "[data-poster]";

test.beforeEach(async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 1440, "one size tells it");
  await page.goto("/frame/kinetic-type");
  await ready(page);
  // The first word is set: what is asked below is asked of a page at work.
  await expect(page.locator(poster)).toHaveAttribute("data-drawn", "", { timeout: 20_000 });
});

/** How far a row's bar lies from the key that is pressed, at its left edge and in its width. */
const astray = (page: Page, group: string) =>
  page.locator(group).evaluate((row) => {
    const bar = row.querySelector(":scope > .mark")!.getBoundingClientRect();
    const key = row.querySelector(':scope > [aria-pressed="true"]')!.getBoundingClientRect();
    return Math.max(Math.abs(bar.left - key.left), Math.abs(bar.width - key.width));
  });

test("lays the bar under the chosen word as wide as the word will be", async ({ page }) => {
  // A project's row across its page, whose words hold no room for their widest: each is as wide
  // as it is set, and the row's own size does not change as one widens.
  const row = "#guide-navigation .room-stage .places";
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  await page.locator(row).scrollIntoViewIfNeeded();
  await page.locator(row).evaluate((group) => {
    (group as HTMLElement).style.width = "100%";
    group.querySelectorAll(".place").forEach((key) => key.removeAttribute("data-label"));
  });
  // The row is laid anew at its new width before a key is pressed.
  await page.waitForTimeout(800);
  await page.locator(`${row} > .place`).nth(2).click();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(2000);
  const off = await page.locator(row).evaluate((group) => {
    const bar = group.querySelector(":scope > .mark")!.getBoundingClientRect();
    const key = group.querySelector(':scope > [aria-current="page"]')!.getBoundingClientRect();
    return Math.max(Math.abs(bar.left - key.left), Math.abs(bar.width - key.width));
  });
  expect(off).toBeLessThanOrEqual(1);
});

test("keeps the bar under the row's own word, whatever a menu in the row calls current", async ({ page }) => {
  const row = "#guide-segmented .room-stage .segments";
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  await page.locator(row).scrollIntoViewIfNeeded();
  await page.locator(row).evaluate((group) =>
    group.insertAdjacentHTML("afterbegin", '<details class="menu"><summary class="button">More</summary><div class="menu-list"><a class="menu-item" href="#" aria-current="page">Here</a></div></details>'),
  );
  await page.locator(`${row} > .segment`).nth(1).click();
  // Under the pointer the chosen word answers, a little wider than its box: it is read at rest.
  await page.mouse.move(0, 0);
  await page.waitForTimeout(2000);
  expect(await astray(page, row)).toBeLessThanOrEqual(1);
});

test("breaks a name of two words between them", async ({ page }) => {
  const side = `${poster} [data-view][data-layout="side"]`;
  await page.locator(`${side} > .word`).evaluate((word) => word.setAttribute("data-word", "GO HARBOUR"));
  await page.locator(`${poster} [data-view]:not([inert]) [data-to="2"]`).click();
  await page.waitForTimeout(3500);
  const lines = await page.locator(`${side} > .letters`).evaluate((layer) => {
    const letters = [...layer.querySelectorAll("span")]
      .filter((one) => one.textContent!.trim() && one.style.visibility !== "hidden")
      .map((one) => ({ letter: one.textContent!, box: one.getBoundingClientRect() }));
    const middle = (Math.min(...letters.map((one) => one.box.top)) + Math.max(...letters.map((one) => one.box.bottom))) / 2;
    return [true, false].map((upper) =>
      letters
        .filter((one) => one.box.top + one.box.height / 2 < middle === upper)
        .sort((a, b) => a.box.left - b.box.left)
        .map((one) => one.letter)
        .join(""),
    );
  });
  expect(lines).toEqual(["GO", "HARBOUR"]);
});

test("sets a word whole that it reads while its page still grows into place", async ({ page }) => {
  // Held still, where each letter stands is the same at every look.
  await page.emulateMedia({ reducedMotion: "reduce" });
  /** Every number of every letter's place in the shown sheet. */
  const places = async (scale: string) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/frame/kinetic-type");
    await ready(page);
    await expect(page.locator(poster)).toHaveAttribute("data-drawn", "", { timeout: 20_000 });
    // As move() brings a page: a little smaller than it will stand, while a size changes under it.
    await page.locator(poster).evaluate((one, to) => (one.style.scale = to), scale);
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.waitForTimeout(1000);
    await page.locator(poster).evaluate((one) => (one.style.scale = ""));
    await page.waitForTimeout(300);
    return page.locator(`${poster} [data-view]:not([inert]) > .letters > span`).evaluateAll((letters) => letters.flatMap((one) => ((one as HTMLElement).style.transform.match(/-?[\d.]+/g) ?? []).map(Number)));
  };
  const standing = await places("");
  const growing = await places("0.9");
  expect(growing).toHaveLength(standing.length);
  // Within a pixel: a sheet's own width is read whole, without its part of one.
  growing.forEach((value, i) => expect(Math.abs(value - standing[i]), `value ${i}`).toBeLessThanOrEqual(2));
});

test("turns a menu's list inwards where it would leave the window", async ({ page }) => {
  await page.locator("main").first().evaluate((main) =>
    main.insertAdjacentHTML("afterbegin", '<div style="display:flex;justify-content:flex-end"><details class="menu" id="put"><summary class="button">More</summary><div class="menu-list"><button type="button" class="menu-item">A choice of some length</button></div></details></div>'),
  );
  await page.locator("#put > summary").click();
  await expect(page.locator("#put")).toHaveAttribute("data-end", "");
  await expect.poll(() => page.locator("#put .menu-item").evaluate((item) => item.getBoundingClientRect().right - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
