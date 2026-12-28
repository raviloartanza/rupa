// Nothing blinks in the shell (PRD, The theme; DESIGN.md, Motion), read by motion-page.ts.
import { expect, test, type Frame, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { frontBox, openBar, openCanvas, report, SLOW, still, up } from "./gallery-page";
import { END, frames, moving, near, restingBox, shapeAt, slow } from "./motion-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;

test.describe("sheets of the dock", () => {
  test("grow out of their control and go back into it", async ({ page }) => {
    await page.goto("/themes/fixture");
    const dock = page.getByRole("group", { name: "Theme dock" });
    await up(page, 60_000);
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
    await up(page, 60_000);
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
    await up(page, 60_000);
    await slow(page);
    const button = dock(page).locator(".copy");
    const wide = () => button.evaluate((element: HTMLElement) => element.offsetWidth);
    const was = await wide();
    await dock(page).getByRole("button", { name: "Copy prompt" }).click();
    await expect(button).toHaveAttribute("data-state", "copied");
    // Its width holds, so that nothing else in the dock is moved by its words.
    expect(await wide()).toBe(was);
    // The old words are still there, going, and kept from what is read; the icon's own sheet
    // slides and is ticked (shell/icon.tsx).
    await expect(button.locator(".swap-was").filter({ hasText: /Copy|Copying/ })).toHaveAttribute("aria-hidden", "true");
    await expect(button.locator("svg[data-icon='copy-sign']")).toHaveAttribute("data-state", "copied");
    await expect(button).toHaveAccessibleName("Copied");
  });

  test("a message that goes keeps its words and its width", async ({ page }) => {
    await page.goto("/themes/fixture");
    await up(page, 60_000);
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

  test("the ground stays for as long as the theme takes to have its words", async ({ page }) => {
    await page.clock.install();
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    await page.route("**/frame/fixture*", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/themes/fixture", { waitUntil: "domcontentloaded" });
    const frame = page.locator(".carrier iframe");
    await expect(frame).toBeAttached();
    await page.clock.fastForward(10_000);
    await expect(frame).toHaveCSS("opacity", "0");
    await expect(page.locator(".theme-page .stage")).toBeVisible();
    release();
    await expect(frame).toHaveCSS("opacity", "1", { timeout: 60_000 });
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

  test("the theme grows out of its panel again on the way forward", async ({ page }) => {
    test.slow();
    await fly(page);
    await page.goBack();
    await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
    // Gone, and not only on its way: sooner, the way forward turns the same flight again.
    await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
    // The flight is short: what the carrier is told is noted as it is told.
    await page.evaluate(() => {
      const seen: string[] = ((window as unknown as { states: string[] }).states = []);
      new MutationObserver(() => seen.push(document.querySelector<HTMLElement>(".carrier")?.dataset.state ?? "")).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
    });
    await page.goForward();
    await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
    expect(await page.evaluate(() => (window as unknown as { states: string[] }).states)).toContain("flying");
  });

  test("a panel of the grid grows into the theme, and the theme goes back into it", async ({ page }) => {
    test.slow();
    await page.goto("/?q=northlight");
    // Pressed where it will stand: the served grid is narrowed to what the address asks first.
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
    await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
    await slow(page);
    // The slowed movements of the page's own arrival would never let it count as still.
    await page.locator('a[data-slug="sample-aurora"]').click({ force: true });
    const around = page.locator(".around");
    await expect(around).toBeAttached(SLOW);
    /** The grid flies about its panel, whole, at a part of the way. */
    const stands = (part: number) =>
      page.evaluate((part) => {
        for (const one of document.getAnimations()) {
          one.pause();
          one.currentTime = Number(one.effect!.getComputedTiming().duration) * part;
        }
        return [".around", ".around-ground", ".carrier"].map((name) => Number(getComputedStyle(document.querySelector(name)!).opacity));
      }, part);
    for (const part of [0.25, 0.5]) expect(await stands(part)).toEqual([1, 1, 1]);
    await page.evaluate(() => document.getAnimations().forEach((one) => one.play()));
  });

  test("the grid and the theme change places with no bare moment, both ways", async ({ page }) => {
    test.slow();
    await page.goto("/?q=northlight");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
    await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
    await page.locator('a[data-slug="sample-aurora"]').click();
    await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
    await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
    await expect(page.locator(".around, .around-ground")).toHaveCount(0);
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await expect(page).toHaveURL(/\/\?q=northlight$/, SLOW);
    await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
    await expect(page.locator(".around, .around-ground")).toHaveCount(0);
    await expect(page.locator(".gallery")).toHaveCSS("visibility", "visible");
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
    await up(page, 60_000);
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
      // The sheet is whole before the clock is slowed: its growing begins a frame after the
      // press, and slowed from there a swatch is not yet drawn where it will stand.
      await restingBox(page.locator("#palette"));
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

  // The top edge cuts the end of the block before: what is read begins under it, and that block
  // grows above the window with the new typeface.
  test("the page holds what is read, where only the end of what stands before it is in sight", async ({ page }) => {
    const frame = await open(page);
    const top = () => frame.evaluate(() => document.getElementById("guide-table-name")!.getBoundingClientRect().top);
    await frame.evaluate(async () => {
      document.documentElement.style.overflowAnchor = "none";
      const before = document.getElementById("guide-list")!;
      // Twice: what comes into sight takes its true height, which moves the rest.
      for (let turn = 0; turn < 2; turn++) {
        window.scrollTo({ top: window.scrollY + before.getBoundingClientRect().bottom - 5, behavior: "instant" });
        for (let height = 0, same = 0; same < 10; same = document.documentElement.scrollHeight === height ? same + 1 : 0) {
          height = document.documentElement.scrollHeight;
          await new Promise(requestAnimationFrame);
        }
      }
    });
    const was = await top();
    await type(page, /^Journal/);
    await expect.poll(() => named(frame)).toContain("Playfair");
    expect(Math.abs((await top()) - was)).toBeLessThan(1);
  });

  test("the colours of the dock's own disc go by way of each other", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("rupa.look.fixture", "own=d9480f"));
    await open(page, "/themes/fixture");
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
    // The bar's body has its size, and the radios their places.
    await expect(page.locator(".navbar")).not.toHaveAttribute("data-moving");
    await restingBox(page.locator("#mode-menu"));
    await finish(page);
  };
  /** The radio of a mode, whether its menu is in sight or not. */
  const radio = (page: Page, mode: "light" | "dark") => page.locator(`#mode-menu input[value="${mode}"]`);
  const menuOpen = (page: Page) => page.locator("#mode-menu:popover-open");
  /** Chooses a mode as a visitor does, opening the menu again where it has closed, also while
      the light is changing, when the browser finds nothing under a press (press.ts). */
  const choose = async (page: Page, mode: "light" | "dark") => {
    if (!(await menuOpen(page).count())) {
      await page.getByRole("button", { name: "Mode" }).click({ force: true });
      await expect(menuOpen(page)).toHaveCount(1);
      await restingBox(page.locator("#mode-menu"));
    }
    await radio(page, mode).check({ force: true });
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
    await choose(page, "dark");
    // Half way, so that the way back is long: slowed, the reversed light lasts only as long
    // as the light had run, which is over before it can be looked at on a quick press.
    await holdAt(page, 0.5);
    await choose(page, "light");
    // Said at once, and the same light runs backwards: nothing is cut and begun again.
    await expect(radio(page, "light")).toBeChecked();
    await expect.poll(async () => (await spreading(page)).every((rate) => rate < 0) && (await spreading(page)).length > 0).toBe(true);
    // The menu closed with the choice and stays closed, though the browser finds no press in
    // a picture of the page.
    await frames(page);
    await expect(menuOpen(page)).toHaveCount(0);
    await finish(page);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    await expect.poll(() => ground(page)).toBe(light);
  });

  test("a press is not lost when it comes before a menu has been shown again", async ({ page }) => {
    await switches(page);
    await slow(page);
    await choose(page, "dark");
    await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Kind" }).click({ force: true });
    const kinds = page.locator("#filter-kind");
    await restingBox(kinds);
    // No frame comes from here on, as on a machine that is behind: what would be done in
    // the next one is still to be done when the next press lands.
    await page.evaluate(() => (window.requestAnimationFrame = () => 0));
    const chip = (name: RegExp) => kinds.getByRole("button", { name, includeHidden: true });
    await chip(/^Finance/).click({ force: true });
    await chip(/^Learning/).click({ force: true });
    await chip(/^Finance/).click({ force: true });
    await expect(chip(/^Learning/)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(/^Finance/)).toHaveAttribute("aria-pressed", "false");
  });

  test("a third press sends it forward again", async ({ page }) => {
    await switches(page);
    const light = await ground(page);
    await slow(page);
    await choose(page, "dark");
    await holdAt(page, 0.5);
    for (const mode of ["light", "dark"] as const) {
      await choose(page, mode);
      await expect.poll(async () => (await spreading(page)).length).toBeGreaterThan(0);
    }
    await expect.poll(async () => (await spreading(page)).every((rate) => rate > 0)).toBe(true);
    await finish(page);
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect.poll(() => ground(page)).not.toBe(light);
  });
});
