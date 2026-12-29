// The bar of each theme's landing page (docs/PRD.md, The theme): held to the window by the
// browser, drawn together once the page is scrolled and open again at its top, with what a link
// brings to rest below it, and no words seen in pieces between its parts. Liquid Glass's own
// checks are in liquid-glass.spec.ts.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

const scrollTo = (page: Page, y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
const open = async (page: Page, slug: string) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/frame/${slug}?settled`);
  await ready(page);
};

/** What a visitor sees of each theme's bar: its own box, or where it floats, its pieces. */
const BARS = {
  "object-stage": "[data-page='landing'] [data-stays]",
  "toy-world": "[data-page='landing'] [data-stays] :is(.brand, .bar-end > *)",
  "kinetic-type": "[data-page='landing'] [data-stays]:not([inert])",
};

/** The window's head the bar covers: from the highest to the lowest edge of what is seen of it. */
const covered = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const boxes = [...document.querySelectorAll(selector)].map((one) => one.getBoundingClientRect()).filter((box) => box.height);
    return { top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)) };
  }, selector);

/** The most a drawn-up bar may cover (PRD, The theme). */
const most = ({ width, height }: { width: number; height: number }) => (height < 500 ? 48 : width < 600 ? 56 : 64);

for (const [slug, selector] of Object.entries(BARS)) {
  test(`keeps ${slug}'s bar at the top, drawn together once the page is scrolled`, async ({ page }, info) => {
    const sizes = [page.viewportSize()!, ...(info.project.name === "phone" ? [{ width: 844, height: 390 }, { width: 320, height: 568 }] : [])];
    for (const size of sizes) {
      await page.setViewportSize(size);
      await open(page, slug);
      const whole = await covered(page, selector);
      for (const y of [400, 100_000]) {
        await scrollTo(page, y);
        await expect.poll(async () => (await covered(page, selector)).bottom, `${size.width} by ${size.height}`).toBeLessThanOrEqual(most(size) + 0.5);
        // Still there: held by the browser, at the window's head.
        expect((await covered(page, selector)).bottom).toBeGreaterThan(32);
      }
      await scrollTo(page, 0);
      await expect.poll(async () => (await covered(page, selector)).bottom).toBeCloseTo(whole.bottom, 0);
    }
  });
}

/** Each bar's pieces, and the heading its theme's first screen opens with. */
const PIECES = {
  "object-stage": ["[data-stays] > *", "h1"],
  "toy-world": ["[data-stays] :is(.brand, .bar-end > *)", "h1"],
  "kinetic-type": ["[data-stays]:not([inert]) :is(.brand, .segment, .count > *)", ".sheet:not([data-off]) .word"],
  "liquid-glass": ["[data-stays] > :is(.brand, nav)", "h1"],
};

/** Twice the text, set before the page starts, as a visitor's own setting is. */
const twiceTheText = (page: Page) =>
  page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("html { font-size: 200% }");
    document.adoptedStyleSheets = [sheet];
  });

// Large text makes a bar's pieces and the words under them larger (PRD, Accessibility).
for (const [slug, [pieces, heading]] of Object.entries(PIECES)) {
  test(`begins ${slug}'s first screen below its bar at twice the text, its pieces apart and in the window`, async ({ page }) => {
    test.skip(page.viewportSize()!.width >= 768, "the windows are set here");
    await twiceTheText(page);
    for (const [width, height] of [[320, 640], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await open(page, slug);
      const faults = () =>
        page.locator("[data-page='landing']").evaluate((land, [pieces, heading]) => {
          const seen = [...land.querySelectorAll(pieces)].filter((one) => one.checkVisibility());
          // Each as far as its words reach, which one that does not fit runs past its box.
          const boxes = seen.map((one) => {
            const range = document.createRange();
            range.selectNodeContents(one);
            const [box, words] = [one.getBoundingClientRect(), range.getBoundingClientRect()];
            return words.width ? { left: words.left, right: words.right, top: box.top, bottom: box.bottom } : box;
          });
          const meet = (a: (typeof boxes)[number], b: (typeof boxes)[number]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          const head = land.querySelector(heading)!.getBoundingClientRect();
          return {
            covered: boxes.filter((box) => meet(box, head)).length,
            over: boxes.flatMap((box, at) => boxes.slice(at + 1).filter((other) => meet(box, other))).length,
            outside: boxes.filter((box) => box.left < -0.5 || box.right > window.screen.width + 0.5).length,
            // Nothing widens the page, which would take the bar's end out of sight.
            wider: Math.max(0, window.innerWidth - window.screen.width),
          };
        }, [pieces, heading]);
      await expect.poll(faults, `${width} by ${height}`).toEqual({ covered: 0, over: 0, outside: 0, wider: 0 });
    }
  });
}

test("keeps Kinetic Type's days and figure whole in the mast drawn up on a lying phone, at twice the text", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "the window is set here");
  await twiceTheText(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, "kinetic-type");
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
  // Where the capitals start: about .15 of their size under the top of an em, which a line centres.
  const highest = () =>
    page.locator("[data-page='landing'] [data-stays]:not([inert]) :is(.segment, .count b)").evaluateAll((all) =>
      Math.min(...all.map((one) => {
        const style = getComputedStyle(one), size = parseFloat(style.fontSize);
        return one.getBoundingClientRect().top + (parseFloat(style.lineHeight) - size) / 2 + size * 0.15;
      })),
    );
  await expect.poll(highest).toBeGreaterThan(0);
});

test("lays no piece of Object Stage's bar over its name on a small phone lying", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "the windows are set here");
  for (const [width, height] of [[640, 360], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await open(page, "object-stage");
    const over = () =>
      page.locator("[data-page='landing']").evaluate((land) => {
        // As far across as their words reach, in the boxes of their lines: the name's box spans the screen.
        const reach = (one: Element) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          const [box, words] = [one.getBoundingClientRect(), range.getBoundingClientRect()];
          return { left: words.left, right: words.right, top: box.top, bottom: box.bottom };
        };
        const name = reach(land.querySelector("h1")!);
        return [...land.querySelectorAll("[data-stays] :is(a, button)")]
          .filter((one) => one.checkVisibility({ visibilityProperty: true }))
          .map(reach)
          .filter((box) => Math.min(box.right, name.right) - Math.max(box.left, name.left) > 1 && Math.min(box.bottom, name.bottom) - Math.max(box.top, name.top) > 1).length;
      });
    await expect.poll(over, `${width} by ${height}`).toBe(0);
    // The maker's name comes with the bar once the page is scrolled.
    await scrollTo(page, 300);
    await expect(page.locator("[data-page='landing'] [data-stays] .brand")).toBeVisible();
    await scrollTo(page, 0);
  }
});

test("keeps Toy World's bar to one row on a lying phone at twice the text", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "the window is set here");
  await twiceTheText(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, "toy-world");
  const boxed = async (piece: string) => (await page.locator(`[data-page='landing'] [data-stays] ${piece}`).boundingBox())!;
  const name = await boxed(".brand"), end = await boxed(".bar-end");
  expect(end.y).toBeLessThan(name.y + name.height);
});

test("marks Object Stage's place in view, and brings a link's part to rest below the bar", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "a phone's bar has no places");
  await open(page, "object-stage");
  const places = page.locator("[data-page='landing'] [data-stays] nav");
  const current = places.locator("[aria-current]");
  await expect(current).toHaveText("Vesper");
  await places.getByRole("link", { name: "Bench" }).click();
  await expect(current).toHaveText("Bench");
  await expect.poll(async () => page.locator("#bench").evaluate((part) => Math.round(part.getBoundingClientRect().top))).toBeGreaterThanOrEqual(Math.floor((await covered(page, BARS["object-stage"])).bottom) - 1);
  await scrollTo(page, 100_000);
  await expect(current).toHaveText("Order");
  await scrollTo(page, 0);
  await expect(current).toHaveText("Vesper");
});

test("shows one mast of Kinetic Type, in the field under it, and turns the days from every screen", async ({ page }) => {
  await open(page, "kinetic-type");
  const live = page.locator("[data-page='landing'] [data-stays]:not([inert])");
  const poster = page.locator("[data-page='landing'] [data-poster]");
  await expect(live).toHaveCount(1);
  const field = () => live.evaluate((mast) => [getComputedStyle(mast).backgroundColor, getComputedStyle(mast.parentElement!).backgroundColor]);
  await page.locator(".setting").evaluate((part) => window.scrollBy({ top: part.getBoundingClientRect().top, behavior: "instant" }));
  await expect(live).toHaveCount(1);
  await expect.poll(async () => live.evaluate((mast) => mast.parentElement!.matches(".setting"))).toBe(true);
  const [mast, under] = await field();
  expect(mast).toBe(under);
  // A day pressed here turns the poster and goes back up to it; the key is still in hand.
  await live.getByRole("button", { name: "Fri 11" }).focus();
  await page.keyboard.press("Enter");
  await expect(poster).toHaveAttribute("data-at", "1");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  await expect(live.getByRole("button", { name: "Fri 11" })).toHaveAttribute("aria-pressed", "true");
  await expect(live.getByRole("button", { name: "Fri 11" })).toBeFocused();
  await expect.poll(async () => live.evaluate((mast) => getComputedStyle(mast).backgroundColor === getComputedStyle(mast.parentElement!).backgroundColor)).toBe(true);
});

// Every section of Kinetic Type has a mast of its own, laid on the same columns.
test("keeps the pieces of Kinetic Type's mast apart and inside the window on every screen", async ({ page }, info) => {
  const sizes = [page.viewportSize()!, ...(info.project.name === "phone" ? [{ width: 320, height: 568 }] : [])];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await open(page, "kinetic-type");
    for (const part of [".sheet:not([data-off])", ".hang", ".setting"]) {
      await page.locator(`[data-page='landing'] ${part}`).first().evaluate((section) => window.scrollBy({ top: section.getBoundingClientRect().top, behavior: "instant" }));
      const faults = () =>
        page.evaluate(() => {
          const mast = document.querySelector("[data-page='landing'] [data-stays]:not([inert])")!;
          // Each piece as far as its words reach: one that does not fit its columns runs past its box.
          const reach = (one: Element) => {
            const range = document.createRange();
            range.selectNodeContents(one);
            return range.getBoundingClientRect();
          };
          const boxes = [...mast.querySelectorAll(".brand, .segments, .count > *")].filter((one) => one.checkVisibility()).map(reach);
          const outside = boxes.filter((box) => box.left < -0.5 || box.right > document.documentElement.clientWidth + 0.5).length;
          const over = boxes.flatMap((box, i) => boxes.slice(i + 1).filter((other) => Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 && Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1)).length;
          // The name and the count share the mast's first lines, so it is never a line taller: on a
          // phone the count's words stand beside the name and its figure beside the days.
          const [first] = [...mast.querySelectorAll(".count > *")].filter((one) => one.checkVisibility());
          const stacked = reach(first).top >= reach(mast.querySelector(".brand")!).bottom;
          return { outside, over, stacked };
        });
      await expect.poll(faults, `${part} at ${size.width} by ${size.height}`).toEqual({ outside: 0, over: 0, stacked: false });
    }
  }
});

// What a visitor has booked comes along with the mast (PRD, The theme).
test("ends Kinetic Type's days with the number of seats on a phone, drawn up too", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "a wider mast holds the count on its one line");
  for (const size of [page.viewportSize()!, { width: 320, height: 568 }]) {
    await page.setViewportSize(size);
    await open(page, "kinetic-type");
    await page.locator("[data-page='landing'] [data-seat]").first().click();
    await scrollTo(page, 600);
    const mast = page.locator("[data-page='landing'] [data-stays]:not([inert])");
    await expect(mast.locator(".count b")).toHaveText("1");
    // The words are still the count's, for a screen reader.
    await expect(mast.locator(".count")).toHaveText(/Your seats\s*1/);
    const where = () =>
      mast.evaluate((mast) => {
        const reach = (one: Element) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          return range.getBoundingClientRect();
        };
        // The figure's own box says it is in the window; the words' reach, what stands beside what.
        const box = mast.querySelector(".count b")!.getBoundingClientRect();
        const figure = reach(mast.querySelector(".count b")!);
        const days = [...mast.querySelectorAll(".segment")].map(reach);
        return {
          seen: box.top >= 0 && box.right <= document.documentElement.clientWidth,
          // One row: the figure stands beside each of the days, after the last of them.
          beside: days.every((day) => figure.top < day.bottom && figure.bottom > day.top && day.right <= figure.left),
        };
      });
    await expect.poll(where, `${size.width} by ${size.height}`).toEqual({ seen: true, beside: true });
  }
});

test("melts Toy World's words before they come between the pieces of its bar", async ({ page }) => {
  await open(page, "toy-world");
  const heading = page.locator("#headline");
  await expect(heading).toHaveCSS("filter", "none");
  // Far enough for the headline to have come up to the pieces.
  await heading.evaluate((words) => window.scrollBy({ top: words.getBoundingClientRect().top - 40, behavior: "instant" }));
  await expect(heading).toHaveCSS("filter", /opacity\(0(\.\d+)?\)/);
  await scrollTo(page, 0);
  await expect(heading).toHaveCSS("filter", "none");
});

test("melts Liquid Glass's page before it comes under the bar", async ({ page }) => {
  await open(page, "liquid-glass");
  const melting = page.locator("[data-page='landing'] [data-melting]");
  await expect(melting).toHaveCount(0);
  await page.locator("#queue").evaluate((part) => window.scrollBy({ top: part.getBoundingClientRect().top, behavior: "instant" }));
  await expect.poll(() => melting.count()).toBeGreaterThan(0);
  await expect(page.locator("#queue")).toHaveCSS("mask-image", /linear-gradient/);
  await scrollTo(page, 0);
  await expect(melting).toHaveCount(0);
});

// Large text makes a mast taller than the room its style sheet leaves it. Giving it that room
// must raise no error: a resize inside the frame that measured it would be one (WebKit,
// browsers.spec.ts, is the engine that reports it).
test("gives Kinetic Type's mast as much room in its sheet as it is tall, with large text", async ({ page }) => {
  await page.addInitScript(() => {
    const faults: string[] = [];
    Object.assign(window, { faults });
    window.addEventListener("error", (event) => faults.push(event.message));
  });
  await open(page, "kinetic-type");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const roomed = () => page.locator("[data-page='landing'] .sheet:not([data-off]) > [data-stays]").first().evaluate((mast: HTMLElement) => parseFloat(mast.parentElement!.style.getPropertyValue("--mast-tall")) === mast.offsetHeight);
  await expect.poll(roomed).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { faults: string[] }).faults)).toEqual([]);
});
