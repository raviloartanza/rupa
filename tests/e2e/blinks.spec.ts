// Nothing blinks in the shell (PRD, The theme; DESIGN.md, Motion). The movements are slowed
// to a hundredth and read at moments of their own clock, so that no test waits for one or
// judges it by the speed of this machine.
import { expect, test, type Frame, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { DURATION, MORPH_AT_MOST } from "../../src/motion/names";
import { frontBox, openBar, openCanvas, report, SLOW, still } from "./gallery-page";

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

/** A menu or sheet starts to grow in the frame after the one it is shown in (motion/morph.ts). */
const frames = (page: Page) => page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));

/** The box of an element as it stands by itself, with no movement on it. */
const restingBox = async (target: Locator) => {
  await frames(target.page());
  return target.evaluate((element) => {
    for (const animation of element.getAnimations().filter((one) => one.constructor === Animation)) animation.finish();
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });
};

/** Long past the end of any movement, on the movement's own clock. */
const END = 10_000;

test.describe("menus", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!laptop(page), "a tablet and a phone have their filters in the sheet");
    await page.goto("/");
    await openBar(page);
  });

  test("as the bar draws in, what the small one holds comes at once, before the rest has gone", async ({ page }) => {
    await slow(page);
    await page.mouse.move(700, 600);
    await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
    await frames(page);
    const opacity = await page.locator(".nav-small").evaluate((element) => {
      for (const one of element.getAnimations()) {
        one.pause();
        one.currentTime = 100;
      }
      return Number(getComputedStyle(element).opacity);
    });
    expect(opacity).toBeGreaterThan(0.2);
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

test.describe("the small bar of a tablet and a phone", () => {
  test.beforeEach(({ page }) => test.skip(laptop(page), "a laptop's bar is one capsule"));

  test("holds what it holds whenever it is there, under the sheet as that comes and goes", async ({ page }) => {
    await page.goto("/");
    const bar = page.locator(".navbar");
    const small = page.locator(".nav-small");
    await expect(bar).toHaveAttribute("data-open", "false", SLOW);
    const held = () =>
      small.evaluate((element) => {
        const { visibility, opacity } = getComputedStyle(element);
        return [visibility, Number(opacity)];
      });
    await slow(page);
    await small.tap();
    await expect(bar).toHaveAttribute("data-open", "true");
    await frames(page);
    await page.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
    expect(await held()).toEqual(["visible", 1]);
    // The open sheet lies over it, so that it is neither seen nor pressed.
    expect(
      await small.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return !!document.elementFromPoint(x + width / 2, y + height / 2)?.closest(".nav-full");
      }),
    ).toBe(true);
    // As the sheet goes, nothing is waited for.
    await page.keyboard.press("Escape");
    await expect(bar).toHaveAttribute("data-open", "false");
    await frames(page);
    expect(await held()).toEqual(["visible", 1]);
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
    // Whole before it has grown, or the page is read through it for most of the way.
    const length = await sheet.evaluate((element) => Number(element.getAnimations().find((one) => one.constructor === Animation)!.effect!.getTiming().duration));
    expect((await shapeAt(sheet, length * 0.45)).opacity).toBeGreaterThan(0.99);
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
    // Both read at rest: with the typefaces in, or the dock still changes its width, and
    // before the press, since the one that is pressed gives under the pointer and rises slowly.
    await page.evaluate(() => document.fonts.ready);
    const [was, want] = [(await from.boundingBox())!, (await to.boundingBox())!];
    await slow(page);
    await press();
    await moving(mark);
    near(await shapeAt(mark, 0), was);
    near(await shapeAt(mark, END), want);
  };

  test.beforeEach(async ({ page }) => {
    await page.goto("/themes/fixture");
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
  });

  test("travels from palette to palette", async ({ page }) => {
    if (page.viewportSize()!.width < 600) {
      await dock(page).getByRole("button", { name: /^Palette/ }).click();
      await restingBox(page.locator("#palette"));
    }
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
    // The names come in with their typefaces, over their radios until they are whole: pressed
    // before that, and slowed, the driver scrolls the sheet about to find the radio.
    await expect(pairs.last().locator(".pair-name")).toHaveCSS("opacity", "1");
    await travels(page, page.locator(".pairs > .choice-mark"), pairs.nth(0), pairs.nth(1), () => pairs.nth(1).locator("input").check());
  });
});

test.describe("what changes gives way", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });
  const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });

  test("the sheet of the bar runs to its new height as a row comes into it", async ({ page }) => {
    test.skip(laptop(page), "a laptop has one row");
    await page.goto("/");
    await openBar(page);
    const sheet = page.locator(".nav-full");
    const was = (await sheet.boundingBox())!;
    await slow(page);
    await page.getByRole("button", { name: /^Dark/ }).click();
    await moving(sheet);
    expect((await shapeAt(sheet, 0)).height).toBeCloseTo(was.height, 0);
    expect((await shapeAt(sheet, END)).height).toBeGreaterThan(was.height + 20);
  });

  test("the word that nothing is found stands over the grid without pushing it", async ({ page }) => {
    await page.goto("/");
    await openBar(page);
    const list = page.locator(".themes");
    const was = (await list.boundingBox())!.y;
    await page.getByRole("searchbox", { name: "Search themes" }).fill("zzzz");
    await expect(page.getByText("No theme fits that yet.", { exact: true }).first()).toBeVisible();
    // The panels that leave fly from the list: pushed down, they would jump before they fade.
    expect((await list.boundingBox())!.y).toBe(was);
  });

  test("filtering far down the grid takes the reader up to what is left, not there at once", async ({ page }) => {
    // Idle, so that what moves the panels has been fetched.
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await openBar(page);
    const box = page.getByRole("searchbox", { name: "Search themes" });
    await box.click();
    const from = await page.evaluate(() => scrollY);
    expect(from).toBeGreaterThan(600);
    const read = await page.evaluateHandle(() => {
      const seen: number[] = [];
      const look = () => {
        seen.push(scrollY);
        requestAnimationFrame(look);
      };
      look();
      return seen;
    });
    await box.fill("zzzz");
    await expect.poll(() => page.evaluate(() => scrollY), SLOW).toBe(0);
    // On the way it was read somewhere between: the page was not put at its top in one frame.
    // One place is enough, as a busy machine draws few.
    const between = (await read.jsonValue()).filter((y) => y > 0 && y < from * 0.98);
    expect(between.length).toBeGreaterThan(0);
  });

  // The wheel and the keys that scroll take over; in the search box those keys are the caret's.
  for (const [title, event, inBox] of [
    ["the reader's own scroll takes over the way up", "wheel", false],
    ["the reader's own keys take over the way up", "keydown", false],
    ["a key pressed in the search box does not stop the way up", "keydown", true],
  ] as const)
    test(title, async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await openBar(page);
      const box = page.getByRole("searchbox", { name: "Search themes" });
      await box.click();
      // Watched from within the page: the way up is shorter than a round trip on a busy machine.
      const way = await page.evaluateHandle(
        ([event, inBox]) => {
          const from = scrollY;
          const read = { from, at: -1, later: -1 };
          const look = () => {
            if (scrollY > from * 0.9) return void requestAnimationFrame(look);
            const target = inBox ? document.activeElement! : window;
            target.dispatchEvent(event === "keydown" ? new KeyboardEvent(event, { key: "PageUp", bubbles: true }) : new WheelEvent(event));
            read.at = scrollY;
            setTimeout(() => (read.later = scrollY), 1500);
          };
          look();
          return read;
        },
        [event, inBox] as const,
      );
      await box.fill("zzzz");
      await expect.poll(async () => (await way.jsonValue()).later, SLOW).toBeGreaterThanOrEqual(0);
      const { at, later } = await way.jsonValue();
      expect(at).toBeGreaterThan(0);
      expect(later).toBe(inBox ? 0 : at);
      // The room held under the list goes once the reader is above it.
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await expect(page.locator(".themes")).toHaveCSS("margin-bottom", "0px");
    });

  test("the words of the copy button cross over to the next", async ({ page }) => {
    await page.goto("/themes/fixture");
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    await slow(page);
    const button = dock(page).locator(".copy");
    const wide = () => button.evaluate((element: HTMLElement) => element.offsetWidth);
    const was = await wide();
    await dock(page).getByRole("button", { name: "Copy prompt" }).click();
    await expect(button).toHaveAttribute("data-state", "copied");
    // Its width holds, so that nothing else in the dock is moved by its words.
    expect(await wide()).toBe(was);
    // The old words and icon are still there, going, and kept from what is read.
    await expect(button.locator(".swap-was").filter({ hasText: /Copy|Copying/ })).toHaveAttribute("aria-hidden", "true");
    await expect(button.locator(".swap-was svg")).toHaveCount(1);
    await expect(button).toHaveAccessibleName("Copied");
  });

  test("a message that goes keeps its words and its width", async ({ page }) => {
    await page.goto("/themes/fixture");
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    await dock(page).getByRole("button", { name: "Copy prompt" }).click();
    const note = page.locator(".note");
    await expect(note).toHaveAttribute("data-shown");
    await expect(note).toContainText("Prompt copied.");
    const width = (await note.boundingBox())!.width;
    await expect(note).not.toHaveAttribute("data-shown", { timeout: 15_000 });
    expect((await note.boundingBox())!.width).toBeCloseTo(width, 0);
    // Said once: there is no text left to be read again.
    await expect(note).toHaveText("");
  });

  test("the bar slides to make room for what comes into it", async ({ page }) => {
    test.skip(!laptop(page), "the bar of a laptop is one row");
    await page.goto("/");
    await openBar(page);
    const pick = page.getByRole("button", { name: "Pick for me" });
    const was = (await pick.boundingBox())!;
    await page.getByRole("button", { name: "Kind" }).click();
    await restingBox(page.locator("#filter-kind"));
    await slow(page);
    await page.locator("#filter-kind").getByRole("button", { name: /^Shops/ }).click();
    await moving(pick);
    // It starts where it was, though the page has been laid out with the new items.
    expect(Math.abs((await shapeAt(pick, 0)).x - was.x)).toBeLessThan(2);
    expect(Math.abs((await shapeAt(pick, END)).x - was.x)).toBeGreaterThan(10);
  });

  test("what says that nothing fits fades as the themes come back", async ({ page }) => {
    await page.goto("/?q=nothing-is-called-this");
    const nothing = page.locator(".nothing");
    await expect(nothing).toBeVisible();
    await nothing.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()));
    await slow(page);
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await expect(nothing).toHaveAttribute("data-gone", "true", { timeout: 1000 });
    expect(await nothing.evaluate((element) => [(element as HTMLElement).inert, getComputedStyle(element).position])).toEqual([true, "absolute"]);
  });

  test("the navbar fades as the canvas flies, and is out of reach at once", async ({ page }) => {
    test.skip(!laptop(page), "one window of it is enough");
    test.slow();
    await openCanvas(page);
    await still(page);
    await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
    const box = await frontBox(page);
    await slow(page);
    // Read frame by frame for as long as the gallery stands: the page it flies to replaces it.
    await page.evaluate(() => {
      const seen = ((window as unknown as { bar: [number, boolean][] }).bar = [] as [number, boolean][]);
      const read = () => {
        const bar = document.querySelector<HTMLElement>(".navbar");
        if (bar) seen.push([Number(getComputedStyle(bar).opacity), bar.inert]);
        requestAnimationFrame(read);
      };
      read();
    });
    await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
    await expect(page).toHaveURL(/\/themes\//, SLOW);
    const seen = await page.evaluate(() => (window as unknown as { bar: [number, boolean][] }).bar);
    expect(seen.some(([opacity]) => opacity > 0 && opacity < 1)).toBe(true);
    expect(seen.filter(([opacity]) => opacity < 1).every(([, inert]) => inert)).toBe(true);
  });
});

test.describe("into a theme and out of it", () => {
  /** A press on the panel in front. */
  const fly = async (page: Page) => {
    await openCanvas(page);
    await still(page);
    await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
    const box = await frontBox(page);
    await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
    await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
    await expect.poll(async () => (await report(page)).asleep, SLOW).toBe(true);
  };

  test("the preview stays for as long as the theme takes to draw its first frame", async ({ page }) => {
    await page.clock.install();
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/frame/fixture*", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/themes/fixture", { waitUntil: "domcontentloaded" });
    const cover = page.getByTestId("cover");
    await expect(cover).toBeVisible();
    await expect(page.locator(".theme-page iframe")).toBeAttached();
    await page.clock.fastForward(10_000);
    await expect(cover).not.toHaveAttribute("data-gone");
    release();
    await expect(cover).toBeHidden({ timeout: 60_000 });
  });

  test("the browser's way back shows the room at once, never a bare ground", async ({ page }) => {
    test.slow();
    await fly(page);
    // Read as the theme's page is taken out of the document, before anything is drawn.
    await page.evaluate(() => {
      const watch = new MutationObserver(() => {
        if (document.querySelector(".theme-page")) return;
        watch.disconnect();
        (window as unknown as { left: string }).left = getComputedStyle(document.querySelector(".room canvas")!.parentElement!).opacity;
      });
      watch.observe(document.body, { childList: true, subtree: true });
    });
    await page.goBack();
    await expect.poll(() => page.evaluate(() => (window as unknown as { left?: string }).left), SLOW).toBe("1");
  });

  test("the theme's page fades in on the way forward", async ({ page }) => {
    test.slow();
    await fly(page);
    await page.goBack();
    await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
    await slow(page);
    await page.goForward();
    await expect.poll(() => page.locator(".theme-page").evaluate((element) => Number(getComputedStyle(element).opacity)), SLOW).toBeLessThan(0.9);
  });

  test("a panel of the grid grows into the theme, and the grid comes back over the theme", async ({ page }) => {
    const crossing = () => page.evaluate(() => document.getAnimations().map((one) => (one.effect as KeyframeEffect).pseudoElement ?? "").filter((name) => name.startsWith("::view-transition-group")));
    /** How strong the page that is left stands, at a part of the way through the crossing. */
    const left = (part: number) =>
      page.evaluate((part) => {
        for (const one of document.getAnimations()) {
          one.pause();
          one.currentTime = Number(one.effect!.getComputedTiming().duration) * part;
        }
        return Number(getComputedStyle(document.documentElement, "::view-transition-old(root)").opacity);
      }, part);
    await page.goto("/?q=northlight");
    // Pressed where it will stand: the served grid is narrowed to what the address asks first.
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
    await slow(page);
    // The slowed movements of the page's own arrival would never let it count as still.
    await page.locator('a[data-slug="sample-aurora"]').click({ force: true });
    await expect.poll(crossing, SLOW).toContain("::view-transition-group(theme-stage)");
    // The grid stands whole under the panel that grows over it: no bare ground around it.
    for (const part of [0.25, 0.5]) expect(await left(part)).toBe(1);
    await page.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
    await expect(page).toHaveURL(/\/themes\/sample-aurora$/);
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await expect(page).toHaveURL(/\/\?q=northlight$/);
    await expect.poll(crossing, SLOW).toContain("::view-transition-group(root)");
    // The grid comes over the theme, which stays whole under it: one page, no parts of its own.
    expect(await crossing()).not.toContain("::view-transition-group(theme-stage)");
    for (const part of [0.25, 0.5]) expect(await left(part)).toBe(1);
  });

  // The served page holds every theme: narrowed only once the script runs, it would move
  // what a visitor is about to press.
  test("an address that asks for some themes shows no grid before it has narrowed it", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/_next/static/**/*.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/?q=northlight", { waitUntil: "commit" });
    const themes = page.locator(".themes");
    await expect(themes.locator("li").first()).toBeAttached();
    expect(await themes.evaluate((element) => getComputedStyle(element).opacity)).toBe("0");
    release();
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
    await expect(themes).toHaveCSS("opacity", "1");
  });
});

test.describe("a new look", () => {
  const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
  const open = async (page: Page, address = "/themes/fixture") => {
    await page.goto(address);
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    return page.frame({ url: /\/frame\/fixture/ })!;
  };
  const named = (frame: Frame) => frame.evaluate(() => document.documentElement.style.getPropertyValue("--font-display"));
  const type = async (page: Page, pair: RegExp) => {
    await dock(page).getByRole("button", { name: /^Type/ }).click();
    await restingBox(page.locator("#pairs"));
    await page.locator("#pairs").getByRole("radio", { name: pair }).check({ force: true });
  };

  test("a typeface is fetched before anything is set in it", async ({ page }) => {
    const frame = await open(page);
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/_next/static/media/*.woff2", async (route) => {
      await held;
      await route.continue();
    });
    await type(page, /^Buoy/);
    // Nothing is set in a stand-in: not the theme, and not the names in the list.
    await page.waitForTimeout(400);
    expect(await named(frame)).toContain("Instrument Sans");
    await expect(page.locator("#pairs .pair-name").last()).toHaveCSS("opacity", "0");
    release();
    await expect.poll(() => named(frame)).toContain("Nunito");
    expect(await frame.evaluate(() => [...document.fonts].some((face) => face.family.includes("Nunito") && face.status === "loaded"))).toBe(true);
    await expect(page.locator("#pairs .pair-name").last()).toHaveCSS("opacity", "1");
  });

  // The page carries far more text in its data than it shows, and asking for the faces with
  // all of it held a phone's thread.
  test("a face is asked for with each letter once", async ({ page }) => {
    await page.addInitScript(() => {
      const load = FontFaceSet.prototype.load;
      const asked: string[] = [];
      (window as unknown as { asked: string[] }).asked = asked;
      FontFaceSet.prototype.load = function (font, text) {
        asked.push(text ?? "");
        return load.call(this, font, text);
      };
    });
    const frame = await open(page);
    const asked = await frame.evaluate(() => (window as unknown as { asked: string[] }).asked);
    expect(asked.length).toBeGreaterThan(0);
    for (const text of asked) expect(text.length).toBe(new Set(text).size);
  });

  // While a look spreads the browser takes the theme to be a picture: a press that found
  // nothing is handed to what stands where it landed, and the spread goes on.
  test("neither a press nor the scroll inside the theme is lost while a look spreads", async ({ page }) => {
    const frame = await open(page);
    const phone = page.viewportSize()!.width < 600;
    // Up from under the dock, which lies over the lower part of a phone's theme.
    await frame.evaluate(() => scrollTo({ top: 200, behavior: "instant" }));
    if (phone) {
      await dock(page).getByRole("button", { name: /^Palette/ }).click();
      // The sheet is whole before the clock is slowed, so that its own growing is not.
      await page.evaluate(() => Promise.all(document.getAnimations().map((one) => one.finished.catch(() => {}))));
    }
    await slow(page);
    await page.getByRole("radio", { name: "Sand" }).check({ force: true });
    if (phone) await page.keyboard.press("Escape");
    const spreading = () => frame.evaluate(() => document.getAnimations().some((one) => (one.effect as KeyframeEffect).pseudoElement === "::view-transition-new(root)"));
    await expect.poll(spreading).toBe(true);
    const button = frame.locator('[data-choose="high"]');
    const box = (await button.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    if (await page.evaluate(() => matchMedia("(pointer: coarse)").matches)) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    expect(await spreading()).toBe(true);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => frame.evaluate(() => scrollY)).toBeGreaterThan(300);
    expect(await spreading()).toBe(true);
  });

  test("a new typeface comes in behind a narrow front, so that two are hardly seen at once", async ({ page }) => {
    const frame = await open(page);
    const front = () => frame.evaluate(() => getComputedStyle(document.documentElement, "::view-transition-new(root)").maskImage);
    await dock(page).getByRole("button", { name: /^Type/ }).click();
    await restingBox(page.locator("#pairs"));
    await slow(page);
    await page.locator("#pairs").getByRole("radio", { name: /^Journal/ }).check({ force: true });
    await expect.poll(() => named(frame)).toContain("Playfair");
    expect(await front()).toContain("47%");
  });

  test("the page holds its place as the typeface changes, where the browser holds none itself", async ({ page }) => {
    const frame = await open(page);
    const top = () => frame.evaluate(() => Math.round((window as unknown as { read: Element }).read.getBoundingClientRect().top));
    await frame.evaluate(async () => {
      document.documentElement.style.overflowAnchor = "none";
      const guide = document.getElementById("guide")!;
      window.scrollTo({ top: window.scrollY + guide.getBoundingClientRect().top + guide.offsetHeight * 0.7, behavior: "instant" });
      // What comes into sight takes its true height, which moves the rest: waited out first.
      for (let height = 0, same = 0; same < 10; same = document.documentElement.scrollHeight === height ? same + 1 : 0) {
        height = document.documentElement.scrollHeight;
        await new Promise(requestAnimationFrame);
      }
      const texts = [...guide.querySelectorAll("h2, h3, p, li")];
      // A text that moves with the page: one that sticks would keep its place whatever happened.
      const moves = (element: Element | null): boolean => !element || (!/fixed|sticky/.test(getComputedStyle(element).position) && moves(element.parentElement));
      (window as unknown as { read: Element }).read = texts.find((text) => text.getBoundingClientRect().top >= 0 && moves(text))!;
    });
    const was = await top();
    await type(page, /^Journal/);
    await expect.poll(() => named(frame)).toContain("Playfair");
    expect(Math.abs((await top()) - was)).toBeLessThan(3);
  });

  test("the colours of the dock's own disc go by way of each other", async ({ page }) => {
    await open(page, "/themes/fixture?own=d9480f");
    if (page.viewportSize()!.width < 600) {
      await dock(page).getByRole("button", { name: /^Palette/ }).click();
      await restingBox(page.locator("#palette"));
    }
    await slow(page);
    await page.getByRole("radio", { name: "Sand" }).check({ force: true });
    const moved = () => page.locator(".disc-own > span").evaluate((disc) => disc.getAnimations({ subtree: true }).map((one) => (one as CSSTransition).transitionProperty));
    await expect.poll(moved).toContain("--disc-ink");
  });
});

test.describe("canvas and grid", () => {
  // Drawn in software, as here, the canvas takes the whole machine: a small window of it is enough.
  test.use({ viewport: { width: 1024, height: 700 } });
  test.beforeEach(() => {
    test.skip(test.info().project.name !== "laptop", "one window of it is enough");
    test.slow();
  });
  const opacity = (page: Page, selector: string) => page.locator(selector).first().evaluate((element) => Number(getComputedStyle(element).opacity));
  /** Opened before any movement is slowed: the bar is waited for until it stands. */
  const choose = (page: Page, name: "Canvas" | "Grid") => page.getByRole("radio", { name }).check({ force: true });
  /** Puts off the latest the gallery waits between canvas and grid (MORPH_AT_MOST), so that a
      slow machine is not cut short half way. */
  const patient = (page: Page) =>
    page.evaluate((longest) => {
      const real = window.setTimeout.bind(window);
      window.setTimeout = ((task: TimerHandler, after?: number) => real(task, after === longest ? 120_000 : after)) as typeof window.setTimeout;
    }, MORPH_AT_MOST);

  test("the panels that have landed are whole at once, and their names come after", async ({ page }) => {
    await openCanvas(page);
    await still(page);
    await openBar(page);
    await slow(page);
    // Read as the gallery says that it is the grid, before anything is drawn of it.
    await page.evaluate(() => {
      const gallery = document.querySelector(".gallery")!;
      const watch = new MutationObserver(() => {
        if (gallery.getAttribute("data-view") !== "grid") return;
        watch.disconnect();
        const read = (selector: string) => Number(getComputedStyle(document.querySelector(selector)!).opacity);
        const after = parseFloat(getComputedStyle(document.querySelector(".panel-name")!).transitionDuration);
        (window as unknown as { landed: number[] }).landed = [read(".themes"), read(".panel-name"), after];
      });
      watch.observe(gallery, { attributes: true });
    });
    await choose(page, "Grid");
    await expect.poll(() => page.evaluate(() => (window as unknown as { landed?: number[] }).landed), SLOW).toBeTruthy();
    const [grid, name, after] = await page.evaluate(() => (window as unknown as { landed: number[] }).landed);
    expect(grid).toBe(1);
    expect(name).toBeLessThan(0.5);
    // The flight and what follows it, together.
    expect(DURATION.fly + after).toBeLessThanOrEqual(1.6);
  });

  test("the panels take the grid's places and fly from them, with nothing waited for but the drawing", async ({ page }) => {
    await openCanvas(page);
    await openBar(page);
    await choose(page, "Grid");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    await expect.poll(() => opacity(page, ".room"), SLOW).toBe(0);
    await openBar(page);
    // Any movement of the grid's own way out would be caught hardly begun.
    await slow(page);
    // Read the moment the grid is told to leave, before anything more is drawn.
    const held = await page.evaluateHandle(() => {
      const gallery = document.querySelector(".gallery")!;
      const boxes = [...document.querySelectorAll(".themes .picture-box")]
        .map((picture) => picture.getBoundingClientRect())
        .filter(({ top, bottom }) => bottom > 0 && top < innerHeight);
      /** How far the worst of the grid's places is from the nearest panel of the canvas. */
      const off = () => {
        const panels = window.__rupaCanvas!.inspect().slabs.filter((slab) => !slab.ghost);
        const corner = (quad: { x: number; y: number }[]) => [Math.min(...quad.map(({ x }) => x)), Math.min(...quad.map(({ y }) => y))];
        return Math.max(...boxes.map(({ left, top }) => Math.min(...panels.map(({ quad }) => Math.hypot(corner(quad)[0] - left, corner(quad)[1] - top)))));
      };
      const seen: { then?: { room: string; picture: string; name: string; off: number } } = {};
      new MutationObserver((_, observer) => {
        if (!gallery.hasAttribute("data-spread")) return;
        observer.disconnect();
        const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
        seen.then = { room: style(".room").opacity, picture: style(".themes .picture-box").visibility, name: style(".themes .panel-name").opacity, off: off() };
      }).observe(gallery, { attributes: true });
      return { seen, off };
    });
    await choose(page, "Canvas");
    await expect.poll(() => held.evaluate(({ seen }) => seen.then), SLOW).toBeTruthy();
    const then = (await held.evaluate(({ seen }) => seen.then))!;
    // The room stands whole and the grid's pictures are gone in one step, the panels in their
    // places; the names are only now on their way out.
    expect(then.room).toBe("1");
    expect(then.picture).toBe("hidden");
    expect(Number(then.name)).toBeGreaterThan(0.9);
    expect(then.off).toBeLessThan(2);
    // And the sphere forms, with no movement of the page to wait for.
    await expect.poll(() => held.evaluate(({ off }) => off()), SLOW).toBeGreaterThan(20);
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  });

  test("a preview goes with its panel to the canvas and back, at the same moment", async ({ page }) => {
    await openCanvas(page);
    await openBar(page);
    await choose(page, "Grid");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    const playing = page.locator(".themes video[data-moving]").first();
    await expect(playing).toBeAttached(SLOW);
    const slug = await playing.evaluate((video) => {
      (video as HTMLElement).dataset.followed = "";
      return video.closest("a")!.dataset.slug!;
    });
    await openBar(page);
    await patient(page);
    await choose(page, "Canvas");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
    // The very element the grid played: there is no other moment to differ by.
    await expect(page.locator(".room video[data-followed]")).toHaveCount(1);
    await openBar(page);
    await choose(page, "Grid");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    await expect(page.locator(`.themes a[data-slug="${slug}"] video[data-followed][data-moving]`)).toHaveCount(1);
  });

  // A flight of more than a second: a press in the middle of it is obeyed from where the
  // panels are, without waiting for them to land.
  test("takes a press while the panels fly to the grid, and turns them back", async ({ page }) => {
    await openCanvas(page);
    await openBar(page);
    await patient(page);
    // No frame from here, so the panels hang where they set out until the press is taken.
    const release = await page.evaluateHandle(() => {
      const real = window.requestAnimationFrame.bind(window);
      const held: FrameRequestCallback[] = [];
      window.requestAnimationFrame = (frame) => held.push(frame);
      return () => {
        window.requestAnimationFrame = real;
        held.splice(0).forEach((frame) => real(frame));
      };
    });
    await choose(page, "Grid");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "to-grid");
    await openBar(page);
    await choose(page, "Canvas");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "to-canvas");
    await release.evaluate((go) => go());
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
    await expect.poll(async () => (await report(page)).moving, SLOW).toBe(false);
  });

  test("the grid stays until the canvas under it has been drawn", async ({ page }) => {
    await openCanvas(page);
    await openBar(page);
    await choose(page, "Grid");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    await expect.poll(() => opacity(page, ".room"), SLOW).toBe(0);
    await openBar(page);
    // What the graphics card has been asked to draw, when the grid is told to leave.
    const told = await page.evaluateHandle(() => {
      let drawings = 0;
      for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"] as const) {
        const real = WebGL2RenderingContext.prototype[name] as (...all: number[]) => void;
        WebGL2RenderingContext.prototype[name] = function (this: WebGL2RenderingContext, ...all: number[]) {
          drawings++;
          real.apply(this, all);
        } as never;
      }
      const gallery = document.querySelector(".gallery")!;
      const seen: { drawings?: number; shown?: boolean } = {};
      new MutationObserver((_, observer) => {
        if (!gallery.hasAttribute("data-spread")) return;
        observer.disconnect();
        seen.drawings = drawings;
        seen.shown = document.querySelector(".room")!.hasAttribute("data-on");
      }).observe(gallery, { attributes: true });
      return seen;
    });
    await choose(page, "Canvas");
    await expect.poll(() => told.evaluate(({ drawings }) => drawings), SLOW).toBeDefined();
    expect(await told.evaluate(({ drawings }) => drawings)).toBeGreaterThan(0);
    expect(await told.evaluate(({ shown }) => shown)).toBe(true);
  });
});

test.describe("light and dark", () => {
  test.beforeEach(({ page }) => test.skip(!laptop(page), "one window of it is enough"));
  const spreading = (page: Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((one) => (one.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"))
        .map((one) => one.playbackRate),
    );
  const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const finish = (page: Page) => page.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
  /** The bar and its menu of modes, standing, before any movement is slowed. */
  const switches = async (page: Page) => {
    await page.goto("/");
    await openBar(page);
    await page.getByRole("button", { name: "Mode" }).click();
    await page.getByRole("radio", { name: "Dark" }).waitFor();
    await frames(page);
    await finish(page);
  };

  /** One pixel of the window as it is seen, its red: black is 0 and white is 255. */
  const seen = async (page: Page, x: number, y: number) =>
    (await sharp(await page.screenshot({ clip: { x, y, width: 1, height: 1 } })).removeAlpha().raw().toBuffer())[0];
  /** Holds the change of light at a part of its time. */
  const holdAt = async (page: Page, part: number) => {
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    await page.evaluate((part) => {
      for (const one of document.getAnimations()) {
        const effect = one.effect as KeyframeEffect;
        if (!effect.pseudoElement?.startsWith("::view-transition")) continue;
        one.pause();
        one.currentTime = part * Number(effect.getComputedTiming().duration);
      }
    }, part);
  };

  test("the new light spreads from the switch that was pressed, whole on both sides of its front", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await switches(page);
    const radio = page.getByRole("radio", { name: "Dark" });
    const from = (await radio.boundingBox())!;
    const { height } = page.viewportSize()!;
    await slow(page);
    await radio.check({ force: true });
    await holdAt(page, 0.15);
    // By the switch the room is dark already, at the far corner it is light still, and
    // neither is a grey between the two.
    expect(await seen(page, from.x + from.width / 2, 2)).toBeLessThan(40);
    expect(await seen(page, 4, height - 4)).toBeGreaterThan(220);
  });

  test("once the front has passed, the old light does not come back", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await switches(page);
    // Every animation that the pictures of the page are ever given, by name.
    const names = await page.evaluateHandle(() => {
      const seen = new Set<string>();
      const look = () => {
        for (const one of document.getAnimations()) {
          if (one instanceof CSSAnimation && (one.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")) seen.add(one.animationName);
        }
        requestAnimationFrame(look);
      };
      look();
      return seen;
    });
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    await expect.poll(async () => (await spreading(page)).length, SLOW).toBe(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-lighting");
    const all = await names.evaluate((seen) => [...seen]);
    expect(all).toContain("light-spreads");
    expect(all.filter((name) => name.includes("fade"))).toEqual([]);
  });

  test("under reduced motion nothing spreads: the light changes in a short fade", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await switches(page);
    await slow(page);
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    const long = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((one) => (one.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"))
        .map((one) => ({ name: (one as CSSAnimation).animationName, lasts: Number(one.effect!.getComputedTiming().duration) })),
    );
    expect(long.map((one) => one.name)).not.toContain("light-spreads");
    expect(Math.max(...long.filter((one) => one.name.includes("fade")).map((one) => one.lasts))).toBe(120);
  });

  test("when the system changes it, with no switch in sight, it comes from the upper edge", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await openBar(page);
    await page.addStyleTag({ content: ".navbar { visibility: hidden }" });
    await frames(page);
    await finish(page);
    const { width, height } = page.viewportSize()!;
    await slow(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await holdAt(page, 0.15);
    expect(await seen(page, width / 2, 2)).toBeLessThan(40);
    expect(await seen(page, 4, height - 4)).toBeGreaterThan(220);
  });

  test("a second press turns the light back from where it is", async ({ page }) => {
    await switches(page);
    const light = await ground(page);
    await slow(page);
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    await page.getByRole("radio", { name: "Light" }).check({ force: true });
    // Said at once, and the same light runs backwards: nothing is cut and begun again.
    await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
    await expect.poll(async () => (await spreading(page)).every((rate) => rate < 0) && (await spreading(page)).length > 0).toBe(true);
    // The menu it was pressed in has not gone, though the browser finds no press in a
    // picture of the page.
    await expect(page.getByRole("radio", { name: "Light" })).toBeVisible();
    await finish(page);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    await expect.poll(() => ground(page)).toBe(light);
  });

  test("the menu of modes stays where it was opened as the bar changes", async ({ page }) => {
    await switches(page);
    const menu = page.locator("#mode-menu");
    const was = (await menu.boundingBox())!;
    await slow(page);
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    near((await menu.boundingBox())!, was);
  });

  test("a press is not lost when it comes before the menu has been shown again", async ({ page }) => {
    await switches(page);
    await slow(page);
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    // No frame comes from here on, as on a machine that is behind: what would be done in
    // the next one is still to be done when the next press lands.
    await page.evaluate(() => (window.requestAnimationFrame = () => 0));
    await page.getByRole("radio", { name: "Light" }).check({ force: true });
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  });

  test("a third press sends it forward again", async ({ page }) => {
    await switches(page);
    const light = await ground(page);
    await slow(page);
    for (const name of ["Dark", "Light", "Dark"]) {
      await page.getByRole("radio", { name }).check({ force: true });
      await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    }
    await expect.poll(async () => (await spreading(page)).every((rate) => rate > 0)).toBe(true);
    // Still open, and still to be pressed: it has not been sent away and called back.
    await expect(page.getByRole("radio", { name: "Dark" })).toBeVisible();
    expect(await page.getByRole("radio", { name: "Dark" }).evaluate((radio) => !radio.closest("[inert]"))).toBe(true);
    await finish(page);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect.poll(() => ground(page)).not.toBe(light);
  });
});

test.describe("between the views", () => {
  test.beforeEach(({ page }) => test.skip(!laptop(page), "a phone has one view"));

  test("the wide view is cut to the box as it becomes the slab, not painted past it", async ({ page }) => {
    await page.goto("/themes/fixture?palette=night");
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    await slow(page);
    await page.getByRole("group", { name: "Theme dock" }).getByRole("radio", { name: "Mobile" }).check({ force: true });
    const spreading = () => page.evaluate(() => document.getAnimations().filter((one) => (one.effect as KeyframeEffect).pseudoElement?.includes("theme-stage")).length);
    await expect.poll(spreading).toBeGreaterThan(0);
    // Early on, while the old view is still whole: the box is already narrower than the window.
    await page.evaluate(() =>
      document.getAnimations().forEach((one) => {
        if ((one.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")) one.currentTime = 40;
      }),
    );
    // Beside it stands the light ground of the page, not the dark theme that was wide.
    const shot = await page.screenshot({ clip: { x: 100, y: 450, width: 1, height: 1 } });
    const red = await page.evaluate(async (png) => {
      // Not fetched: the page's policy lets nothing be fetched from a data address.
      const bytes = Uint8Array.from(atob(png), (letter) => letter.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const paper = new OffscreenCanvas(1, 1).getContext("2d")!;
      paper.drawImage(image, 0, 0);
      return paper.getImageData(0, 0, 1, 1).data[0];
    }, shot.toString("base64"));
    expect(red).toBeGreaterThan(180);
  });
});
