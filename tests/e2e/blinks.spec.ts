// Nothing blinks in the shell (PRD, The theme; DESIGN.md, Motion). The movements are slowed
// to a hundredth and read at moments of their own clock, so that no test waits for one or
// judges it by the speed of this machine.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openBar } from "./gallery-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;

/** From here on every movement of CSS and of the Web Animations API takes a hundred times as long. */
async function slow(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate", { playbackRate: 0.01 });
}

// The movements the shell makes itself: not the CSS transitions, one of which only keeps a
// closing element on the screen for as long as it moves.
const moving = (target: Locator) => expect.poll(() => target.evaluate((element) => element.getAnimations().filter((one) => one.constructor === Animation).length)).toBeGreaterThan(0);

/** What an element shows at a moment of its movements: its box, less what is clipped off it. */
const shapeAt = (target: Locator, at: number) =>
  target.evaluate((element, at) => {
    for (const animation of element.getAnimations().filter((one) => one.constructor === Animation)) {
      animation.pause();
      animation.currentTime = at;
    }
    const box = element.getBoundingClientRect();
    const inset = getComputedStyle(element).clipPath.match(/^inset\((.*?)(?: round .*)?\)$/)?.[1].split(" ").map(parseFloat);
    const [top, right = top, bottom = top, left = right] = inset ?? [0, 0, 0, 0];
    const [cutLeft, cutRight, cutTop, cutBottom] = [left, right, top, bottom].map((cut) => Math.max(0, cut));
    return {
      x: box.x + cutLeft,
      y: box.y + cutTop,
      width: box.width - cutLeft - cutRight,
      height: box.height - cutTop - cutBottom,
      opacity: Number(getComputedStyle(element).opacity),
    };
  }, at);

const near = (shape: { x: number; y: number; width: number; height: number }, box: { x: number; y: number; width: number; height: number }) => {
  for (const side of ["x", "y", "width", "height"] as const) expect(Math.abs(shape[side] - box[side]), side).toBeLessThan(2);
};

/** The box of an element as it stands by itself, with no movement on it. */
const restingBox = (target: Locator) =>
  target.evaluate((element) => {
    for (const animation of element.getAnimations().filter((one) => one.constructor === Animation)) animation.finish();
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });

/** Long past the end of any movement, on the movement's own clock. */
const END = 10_000;

test.describe("menus", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!laptop(page), "a tablet and a phone have their filters in the sheet");
    await page.goto("/");
    await openBar(page);
  });

  test("grows out of its control and goes back into it", async ({ page }) => {
    const opener = page.getByRole("button", { name: "Kind" });
    const menu = page.locator("#filter-kind");
    await slow(page);
    await opener.click();
    await moving(menu);
    const button = (await opener.boundingBox())!;
    near(await shapeAt(menu, 0), button);
    expect((await shapeAt(menu, 0)).opacity).toBe(0);
    const whole = await shapeAt(menu, END);
    expect(whole.height).toBeGreaterThan(button.height * 2);
    near(whole, await restingBox(menu));

    await page.keyboard.press("Escape");
    await moving(menu);
    // Closing, it is out of the order of the keyboard and of what is read at once.
    await expect.poll(() => menu.evaluate((element) => (element as HTMLElement).inert)).toBe(true);
    near(await shapeAt(menu, 0), whole);
    const gone = await shapeAt(menu, END);
    near(gone, button);
    expect(gone.opacity).toBe(0);
  });

  test("takes over the shape of the menu it takes the place of", async ({ page }) => {
    const first = page.locator("#filter-kind");
    const second = page.locator("#filter-mood");
    await page.getByRole("button", { name: "Kind" }).click();
    const was = await restingBox(first);
    await slow(page);
    await page.getByRole("button", { name: "Mood" }).click();
    await moving(second);
    // What is seen at the start is the old shape: the one that leaves holds it whole, and the
    // one that comes stands in its place, cut to it, or as much of it as its box can show.
    near(await shapeAt(first, 0), was);
    const start = await shapeAt(second, 0);
    near(start, { ...was, height: Math.min(was.height, start.height) });
    expect(start.opacity).toBe(0);
    const whole = await shapeAt(second, END);
    expect(Math.abs(whole.x - was.x)).toBeGreaterThan(20);
    // The one that leaves follows the same shape, under the one that comes.
    const followed = await shapeAt(first, END);
    expect(Math.abs(followed.x - whole.x)).toBeLessThan(2);
    expect(followed.opacity).toBe(0);
    near(whole, await restingBox(second));
    // Once it has been followed, it goes.
    await first.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()));
    await expect(first).toBeHidden();
  });

  test("turns back from where it is", async ({ page }) => {
    const opener = page.getByRole("button", { name: "Kind" });
    const menu = page.locator("#filter-kind");
    await slow(page);
    await opener.click();
    await moving(menu);
    const half = await shapeAt(menu, 40);
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await shapeAt(menu, 0)).height).toBeCloseTo(half.height, 0);
  });

  test("comes at once for a visitor who asks for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await slow(page);
    await page.getByRole("button", { name: "Kind" }).click();
    await expect(page.locator("#filter-kind")).toBeVisible();
    expect(await page.locator("#filter-kind").evaluate((element) => element.getAnimations().filter((one) => one.constructor === Animation).length)).toBe(0);
  });
});

test.describe("sheets of the dock", () => {
  test("grow out of their control and go back into it", async ({ page }) => {
    await page.goto("/themes/fixture");
    const dock = page.getByRole("group", { name: "Theme dock" });
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    const opener = dock.getByRole("button", { name: /^Type/ });
    const sheet = page.locator("#pairs");
    await slow(page);
    await opener.click();
    await moving(sheet);
    const button = (await opener.boundingBox())!;
    near(await shapeAt(sheet, 0), button);
    const whole = await shapeAt(sheet, END);
    near(whole, await restingBox(sheet));
    await page.keyboard.press("Escape");
    await moving(sheet);
    near(await shapeAt(sheet, END), button);
    await expect.poll(() => sheet.evaluate((element) => (element as HTMLElement).inert)).toBe(true);
  });
});

test.describe("the mark of a choice", () => {
  const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
  const travels = async (page: Page, mark: Locator, from: Locator, to: Locator, press: () => Promise<unknown>) => {
    const was = (await from.boundingBox())!;
    await slow(page);
    await press();
    await moving(mark);
    near(await shapeAt(mark, 0), was);
    near(await shapeAt(mark, END), (await to.boundingBox())!);
  };

  test.beforeEach(async ({ page }) => {
    await page.goto("/themes/fixture");
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
  });

  test("travels from palette to palette", async ({ page }) => {
    if (page.viewportSize()!.width < 600) await dock(page).getByRole("button", { name: /^Palette/ }).click();
    const discs = page.locator(".palettes .disc");
    await expect(page.locator(".palettes > .choice-mark")).toBeVisible();
    await travels(page, page.locator(".palettes > .choice-mark"), discs.nth(0), discs.nth(1), () => discs.nth(1).locator("input").check());
  });

  test("travels from view to view", async ({ page }) => {
    test.skip(page.viewportSize()!.width < 600, "a phone has one view");
    const views = page.locator(".views .view");
    await travels(page, page.locator(".views > .choice-mark"), views.nth(0), views.nth(1), () => views.nth(1).locator("input").check());
  });

  test("travels from pair to pair", async ({ page }) => {
    await dock(page).getByRole("button", { name: /^Type/ }).click();
    const pairs = page.locator("#pairs .pair");
    await restingBox(page.locator("#pairs"));
    await travels(page, page.locator(".pairs > .choice-mark"), pairs.nth(0), pairs.nth(1), () => pairs.nth(1).locator("input").check());
  });
});
