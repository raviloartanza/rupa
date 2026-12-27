// The navbar's menus, its sheet, and its pop-up (DESIGN.md, Navbar and Interface Components;
// PRD, FR-09, FR-13, FR-20): each grows out of its button and goes back into it, with the
// dock's own movement, and the navbar keeps its size.
import { expect, test, type Page } from "@playwright/test";
import { openBar, openCanvas } from "./gallery-page";
import { END, frames, moving, near, restingBox, shapeAt, slow } from "./motion-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;
const bar = (page: Page) => page.locator(".navbar");
const button = (page: Page, name: string) => bar(page).getByRole("button", { name: new RegExp(`^${name}(\\s*\\d+)?$`) });
const menu = (page: Page, id: string) => page.locator(`#${id}`);
const MENUS = [
  ["Kind", "filter-kind"],
  ["Mood", "filter-mood"],
  ["Tone", "filter-tone"],
  ["Mode", "mode-menu"],
] as const;

const press = (page: Page, target: ReturnType<Page["locator"]>) => (laptop(page) ? target.click() : target.tap());
const capsule = async (page: Page) => (await page.locator(".nav-capsule").boundingBox())!;
/** How long the movement on an element lasts. */
const lasts = (page: Page, id: string) => menu(page, id).evaluate((element) => Number(element.getAnimations().find((one) => one.constructor === Animation)!.effect!.getTiming().duration));

async function open(page: Page) {
  await page.goto("/");
  await openBar(page);
}

test.describe("each menu", () => {
  for (const [name, id] of MENUS) {
    test(`of ${name} grows out of its button, and goes back into it, shorter`, async ({ page }) => {
      await open(page);
      const own = button(page, name);
      const before = await capsule(page);
      await slow(page);
      await press(page, own);
      await expect(own).toHaveAttribute("aria-expanded", "true");
      await moving(menu(page, id));
      const from = (await own.boundingBox())!;
      near(await shapeAt(menu(page, id), 0), from);
      const opening = await lasts(page, id);
      const whole = await shapeAt(menu(page, id), END);
      const rest = await restingBox(menu(page, id));
      near(whole, rest);
      // Below its button, and inside the window.
      const { width, height } = page.viewportSize()!;
      expect(rest.y).toBeGreaterThanOrEqual(from.y + from.height);
      expect(rest.x).toBeGreaterThanOrEqual(8);
      expect(rest.x + rest.width).toBeLessThanOrEqual(width - 8);
      expect(rest.y + rest.height).toBeLessThanOrEqual(height - 8);
      // The bar itself keeps its size.
      expect(await capsule(page)).toEqual(before);

      await page.keyboard.press("Escape");
      await expect(own).toHaveAttribute("aria-expanded", "false");
      await moving(menu(page, id));
      expect(await lasts(page, id)).toBeLessThan(opening);
      near(await shapeAt(menu(page, id), END), (await own.boundingBox())!);
    });
  }

  test("goes on from where it is when turned back half way", async ({ page }) => {
    await open(page);
    const own = button(page, "Kind");
    await slow(page);
    await press(page, own);
    await moving(menu(page, "filter-kind"));
    const half = await shapeAt(menu(page, "filter-kind"), (await lasts(page, "filter-kind")) * 0.4);
    await menu(page, "filter-kind").evaluate((element) => element.getAnimations().forEach((one) => one.constructor === Animation && one.play()));
    await press(page, own);
    await expect(own).toHaveAttribute("aria-expanded", "false");
    await frames(page);
    const back = await shapeAt(menu(page, "filter-kind"), 0);
    expect(Math.abs(back.height - half.height)).toBeLessThan(12);
    expect(Math.abs(back.width - half.width)).toBeLessThan(12);
  });

  test("takes over the shape of the one before it, and travels to its own button", async ({ page }) => {
    await open(page);
    await press(page, button(page, "Kind"));
    const first = await restingBox(menu(page, "filter-kind"));
    await slow(page);
    await press(page, button(page, "Mood"));
    await expect(button(page, "Mood")).toHaveAttribute("aria-expanded", "true");
    await expect(button(page, "Kind")).toHaveAttribute("aria-expanded", "false");
    await moving(menu(page, "filter-mood"));
    const start = await shapeAt(menu(page, "filter-mood"), 0);
    // It begins where Kind's stood, cut to no more than its own size.
    expect(Math.abs(start.x - first.x)).toBeLessThan(2);
    expect(Math.abs(start.y - first.y)).toBeLessThan(2);
    await shapeAt(menu(page, "filter-mood"), END);
    const second = await restingBox(menu(page, "filter-mood"));
    const under = (await button(page, "Mood").boundingBox())!;
    const { width } = page.viewportSize()!;
    const centred = Math.min(Math.max(under.x + under.width / 2 - second.width / 2, 12), width - second.width - 12);
    expect(Math.abs(second.x - centred)).toBeLessThan(2);
  });

  test("leaves nothing of the one before it round the new one", async ({ page }) => {
    await open(page);
    await press(page, button(page, "Kind"));
    await restingBox(menu(page, "filter-kind"));
    await slow(page);
    await press(page, button(page, "Tone"));
    await moving(menu(page, "filter-tone"));
    // The longer of the two: whole until the new one covers it, and gone before that one rests.
    expect((await shapeAt(menu(page, "filter-tone"), 220)).opacity).toBeGreaterThan(0.99);
    expect((await shapeAt(menu(page, "filter-kind"), 300)).opacity).toBeLessThan(0.1);
  });

  test("comes at once for a visitor who asks for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await press(page, button(page, "Kind"));
    await frames(page);
    expect(await menu(page, "filter-kind").evaluate((element) => element.getAnimations().filter((one) => one.constructor === Animation).length)).toBe(0);
    await expect(menu(page, "filter-kind")).toBeVisible();
  });
});

test.describe("a filter's menu", () => {
  test("stays while labels are switched, and its button carries their number", async ({ page }) => {
    await open(page);
    const before = await capsule(page);
    await press(page, button(page, "Kind"));
    const list = menu(page, "filter-kind");
    await list.getByRole("button", { name: /^Finance/ }).click();
    await expect(button(page, "Kind")).toHaveText("Kind1");
    await list.getByRole("button", { name: /^Learning/ }).click();
    await expect(button(page, "Kind")).toHaveText("Kind2");
    await expect(list).toBeVisible();
    await expect(list.getByRole("button", { name: /^Finance/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/kind=finance/);
    expect((await capsule(page)).y).toBe(before.y);
  });

  test("scrolls in itself where the window is short", async ({ page }) => {
    test.skip(laptop(page), "short windows are a phone's or a tablet's, lying down or not");
    for (const size of [
      { width: 320, height: 568 },
      { width: 844, height: 390 },
      { width: 568, height: 320 },
    ]) {
      await page.setViewportSize(size);
      await open(page);
      await button(page, "Kind").click();
      const list = menu(page, "filter-kind");
      const box = await restingBox(list);
      expect(box.x, `${size.width}x${size.height}`).toBeGreaterThanOrEqual(8);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width - 8);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height - 8);
      expect(box.height).toBeGreaterThanOrEqual(160);
      const last = list.getByRole("button").last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("the menu of modes", () => {
  const radio = (page: Page, name: string) => menu(page, "mode-menu").getByRole("radio", { name });

  test("holds the three with their names, closes with the choice, and the light spreads from what was pressed", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page);
    await press(page, button(page, "Mode"));
    for (const name of ["Light", "Dark", "System"]) await expect(menu(page, "mode-menu").getByText(name, { exact: true })).toBeVisible();
    await restingBox(menu(page, "mode-menu"));
    const from = (await radio(page, "Dark").boundingBox())!;
    await radio(page, "Dark").click();
    await expect(button(page, "Mode")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    const [x, y] = await page.evaluate(() => ["--light-x", "--light-y"].map((name) => parseFloat(document.documentElement.style.getPropertyValue(name))));
    expect(Math.abs(x - (from.x + from.width / 2))).toBeLessThan(2);
    expect(Math.abs(y - (from.y + from.height / 2))).toBeLessThan(2);
  });

  test("closes on the choice that already stands", async ({ page }) => {
    await open(page);
    await press(page, button(page, "Mode"));
    await radio(page, "System").click();
    await expect(button(page, "Mode")).toHaveAttribute("aria-expanded", "false");
  });

  test("stays while the arrow keys move between the modes, and closes on Enter", async ({ page }) => {
    test.skip(!laptop(page), "a keyboard's way");
    await open(page);
    await button(page, "Mode").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(radio(page, "System")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(radio(page, "Light")).toBeChecked();
    await expect(menu(page, "mode-menu")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(button(page, "Mode")).toHaveAttribute("aria-expanded", "false");
    await expect(button(page, "Mode")).toBeFocused();
  });
});

test.describe("the keyboard", () => {
  test.beforeEach(({ page }) => test.skip(!laptop(page), "a keyboard's way"));

  test("goes into a menu after its button, and Escape brings it back", async ({ page }) => {
    await open(page);
    await button(page, "Tone").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(menu(page, "filter-tone").getByRole("button").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu(page, "filter-tone")).toBeHidden();
    await expect(button(page, "Tone")).toBeFocused();
    await expect(bar(page)).toHaveAttribute("data-open", "true");
  });
});

test.describe("a press beside an open menu", () => {
  test("on a laptop closes it, and does what was pressed", async ({ page }) => {
    test.skip(!laptop(page), "a tablet and a phone have a sheet");
    await open(page);
    await button(page, "Tone").click();
    await page.getByRole("searchbox", { name: "Search themes" }).click();
    await expect(menu(page, "filter-tone")).toBeHidden();
    await expect(page.getByRole("searchbox", { name: "Search themes" })).toBeFocused();
    await button(page, "Kind").click();
    await page.mouse.click(40, 600);
    await expect(menu(page, "filter-kind")).toBeHidden();
  });

  test("on a tablet and a phone closes the menu only, and the next closes the sheet", async ({ page }) => {
    test.skip(laptop(page), "a laptop's bar is one row");
    await open(page);
    await button(page, "Tone").tap();
    const { width, height } = page.viewportSize()!;
    const beside = () => page.touchscreen.tap(width - 6, height * 0.62);
    await beside();
    await expect(menu(page, "filter-tone")).toBeHidden();
    await page.waitForTimeout(1200);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
    await expect(page).toHaveURL(/\/$/);
    await beside();
    await expect(bar(page)).toHaveAttribute("data-open", "false");
    await expect(page).toHaveURL(/\/$/);
  });

  test("on a phone's canvas enters no theme, and a drag closes the menu before the sheet", async ({ page }) => {
    test.skip(laptop(page), "a laptop's bar is one row");
    // Drawn without a graphics card, the canvas takes its time.
    test.slow();
    await openCanvas(page);
    await openBar(page);
    await button(page, "Tone").tap();
    const { width, height } = page.viewportSize()!;
    await page.touchscreen.tap(width / 2, height * 0.66);
    await expect(menu(page, "filter-tone")).toBeHidden();
    await page.waitForTimeout(600);
    await expect(page).toHaveURL(/\/$/);
    await expect(bar(page)).toHaveAttribute("data-open", "true");

    await button(page, "Tone").tap();
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, x?: number) => session.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: x === undefined ? [] : [{ x, y: height * 0.66 }] });
    await touch("touchStart", width / 2 + 80);
    for (let x = width / 2 + 60; x > width / 2 - 80; x -= 20) await touch("touchMove", x);
    await touch("touchEnd");
    await expect(menu(page, "filter-tone")).toBeHidden();
    await page.waitForTimeout(1200);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
  });

  test("leaves the sheet open, 900 ms and more after its menu has closed", async ({ page }) => {
    test.skip(laptop(page), "a laptop's bar is one row");
    await open(page);
    await button(page, "Mood").tap();
    await button(page, "Mood").tap();
    await expect(menu(page, "filter-mood")).toBeHidden();
    await page.waitForTimeout(1400);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
  });
});

test.describe("the sheet of a tablet and a phone", () => {
  test.beforeEach(({ page }) => test.skip(laptop(page), "a laptop's bar is one row"));

  test("is small: the search, the three filters in a row, and the icons in a row with their names", async ({ page }) => {
    for (const size of [page.viewportSize()!, { width: 320, height: 568 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(size);
      await open(page);
      const boxes = async (names: string[]) => Promise.all(names.map(async (name) => (await button(page, name).boundingBox())!));
      const search = (await page.getByRole("searchbox", { name: "Search themes" }).boundingBox())!;
      const filters = await boxes(["Kind", "Mood", "Tone"]);
      const icons = await boxes(["Pick for me", "How it works", "Pause previews", "Mode"]);
      for (const row of [filters, icons]) {
        expect(new Set(row.map((box) => Math.round(box.y))).size, `${size.width}: one row`).toBe(1);
        for (const box of row) expect(box.height).toBeGreaterThanOrEqual(44);
        for (const box of row) expect(box.width).toBeGreaterThanOrEqual(44);
      }
      expect(filters[0].y).toBeGreaterThan(search.y + search.height - 1);
      expect(icons[0].y).toBeGreaterThan(filters[0].y + filters[0].height - 1);
      const sheet = await capsule(page);
      expect(sheet.height, `${size.width}x${size.height}`).toBeLessThanOrEqual(260);
      expect(sheet.y + sheet.height).toBeLessThanOrEqual(size.height);
      for (const name of ["Pick for me", "How it works", "Pause previews", "Mode"]) {
        const word = button(page, name).locator(".sheet-name");
        await expect(word).toBeVisible();
        expect(await button(page, name).evaluate((element) => element.scrollWidth - element.clientWidth), `${name} at ${size.width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("how it works", () => {
  const dialog = (page: Page) => page.getByRole("dialog", { name: "How it works" });

  test("is a pop-up in the middle, grown out of its button and back into it", async ({ page }) => {
    await open(page);
    const own = button(page, "How it works");
    const from = (await own.boundingBox())!;
    await slow(page);
    await press(page, own);
    await expect(dialog(page)).toBeVisible();
    await moving(dialog(page));
    near(await shapeAt(dialog(page), 0), from);
    await shapeAt(dialog(page), END);
    const box = await restingBox(dialog(page));
    const { width, height } = page.viewportSize()!;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2);
    expect(Math.abs(box.y + box.height / 2 - height / 2)).toBeLessThan(2);
    expect(box.width).toBeLessThanOrEqual(560);
    await expect(dialog(page).getByRole("listitem")).toHaveCount(3);
    await expect(dialog(page).getByRole("button", { name: "Close" })).toBeVisible();
    // On a phone and a tablet the sheet it came from is gone by then.
    if (!laptop(page)) await expect(bar(page)).toHaveAttribute("data-open", "false");
    else await expect(bar(page)).toHaveAttribute("data-open", "true");

    await expect(bar(page)).not.toHaveAttribute("data-moving");
    await page.keyboard.press("Escape");
    await moving(dialog(page));
    // It is seen on its way back, not gone at the press.
    expect((await shapeAt(dialog(page), 40)).opacity).toBeGreaterThan(0.9);
    const back = laptop(page) ? (await own.boundingBox())! : null;
    const end = await shapeAt(dialog(page), END);
    if (back) near(end, back);
    else {
      // Into the capsule, which is where the sheet went.
      expect(Math.abs(end.x + end.width / 2 - width / 2)).toBeLessThan(2);
      expect(end.y).toBeLessThan(40);
      expect(end.height).toBeLessThanOrEqual(58);
    }
    await dialog(page).evaluate((element) => element.getAnimations().forEach((one) => one.finish()));
    await expect(dialog(page)).toBeHidden();
    // A finger's way back leaves no focus in a sheet that is gone: WebKit would open it again.
    if (!laptop(page)) {
      expect(await page.evaluate(() => !!document.activeElement?.closest(".navbar"))).toBe(false);
      await expect(bar(page)).toHaveAttribute("data-open", "false");
    }
  });

  test("holds the laptop's bar while it is read", async ({ page }) => {
    test.skip(!laptop(page), "a tablet and a phone close their sheet");
    await open(page);
    await button(page, "How it works").click();
    await page.mouse.move(700, 700);
    await page.waitForTimeout(1500);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
    await dialog(page).getByRole("button", { name: "Close" }).click();
    await expect(bar(page)).toHaveAttribute("data-open", "false");
  });
});
