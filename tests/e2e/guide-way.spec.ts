// The way to a room does not rest on a browser carrying a view transition through: on an iPhone,
// on 26 December, neither the dock's button nor the guide's contents moved the page inside a
// theme's page. No engine here shows that, so a browser that never calls back is made up, and
// one that calls itself iOS.
import { expect, test, type Frame, type Page } from "@playwright/test";
import { ready } from "./frame-page";

// Both are given to the frame's page once it stands: what is laid on the page before it has
// loaded does not reach the document a frame ends up with.

/** A browser that takes a transition and never calls back: how many it was asked for is counted. */
const neverCallsBack = () => {
  const never = () => new Promise<void>(() => {});
  Object.assign(window, { asked: 0 });
  document.startViewTransition = (() => {
    (window as unknown as { asked: number }).asked++;
    return { ready: never(), finished: never(), updateCallbackDone: never(), skipTransition: () => {} };
  }) as unknown as typeof document.startViewTransition;
};

/** iOS's own property, which its browsers alone know. */
const callsItselfIos = () => {
  const own = CSS.supports.bind(CSS);
  CSS.supports = ((property: string, value?: string) => property === "-webkit-touch-callout" || (value === undefined ? own(property) : own(property, value))) as typeof CSS.supports;
};

/** How far a room stands from where the way leaves it. */
const off = (on: Page | Frame, id: string) =>
  on.evaluate((id) => {
    const room = document.getElementById(id)!;
    const top = room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop);
    return Math.abs(Math.min(top, document.documentElement.scrollHeight - innerHeight - scrollY));
  }, id);

test.describe("inside a theme's page", () => {
  /** The theme's page, and the frame in it, with whatever a browser is to do laid on that. */
  async function open(page: Page, address = "/themes/sample-aurora", browsers: (() => void)[] = []) {
    await page.goto(address);
    await expect(page.frameLocator(".theme-page iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
    const frame = page.frames().find((frame) => frame.url().includes("/frame/"))!;
    for (const browser of browsers) await frame.evaluate(browser);
    return frame;
  }

  test("is there at once on iOS, by the dock's button and by the contents, with no view transition asked for", async ({ page }) => {
    const frame = await open(page, undefined, [neverCallsBack, callsItselfIos]);
    await page.getByRole("button", { name: "Components" }).click();
    await expect.poll(() => off(frame, "guide")).toBeLessThan(4);
    const entry = frame.locator(".guide-contents-group[data-current] a").nth(2);
    const id = (await entry.getAttribute("href"))!.slice(1);
    await entry.click();
    await expect.poll(() => off(frame, id)).toBeLessThan(4);
    expect(await frame.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
  });

  test("is there though the browser never calls back", async ({ page }) => {
    const frame = await open(page, undefined, [neverCallsBack]);
    await page.getByRole("button", { name: "Components" }).click();
    await expect.poll(() => off(frame, "guide"), { timeout: 10_000 }).toBeLessThan(4);
    await expect(frame.locator("html")).not.toHaveAttribute("data-going", /.*/);
    expect(await frame.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1);
  });

  // Asked for on a staging address alone, to be photographed where nobody can look.
  test("tells of the way on a staging address that asks, and nowhere else", async ({ page }) => {
    const frame = await open(page, "http://staging-rupa.localhost:3100/themes/sample-aurora?trace");
    await page.getByRole("button", { name: "Components" }).click();
    await expect(page.locator("#rupa-trace")).toContainText("dock: the guide is asked for");
    await expect(frame.locator("#rupa-trace")).toContainText(/to guide: at 0, \d+ to go[\s\S]*landed guide: at \d+, 0 to go[\s\S]*later guide/, { timeout: 10_000 });

    for (const address of ["/themes/sample-aurora?trace", "http://staging-rupa.localhost:3100/themes/sample-aurora"]) {
      const plain = await open(page, address);
      await page.getByRole("button", { name: "Components" }).click();
      await expect.poll(() => off(plain, "guide"), { timeout: 10_000 }).toBeLessThan(4);
      await expect(page.locator("#rupa-trace")).toHaveCount(0);
      await expect(plain.locator("#rupa-trace")).toHaveCount(0);
    }
  });
});

test.describe("where what is above the place grows", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/frame/fixture");
    await ready(page);
    // As Safari, which does not hold the place by itself when the page grows above it.
    await page.addStyleTag({ content: "html { overflow-anchor: none }" });
  });
  const grow = () => document.getElementById("guide")!.before(Object.assign(document.createElement("div"), { style: "height: 300px" }));

  test("comes to rest at its place, though it grew late on the way", async ({ page }) => {
    await page.evaluate(() => document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click());
    // Half way through the melt, after the way's own second look at its place.
    await page.waitForFunction(() => document.getAnimations().some((flight) => (flight.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition") && Number(flight.currentTime) > 200));
    await page.evaluate(grow);
    await expect(page.locator("html")).not.toHaveAttribute("data-going", /.*/);
    await expect.poll(() => off(page, "guide-tooltip")).toBeLessThan(4);
  });

  test("stays at its place when it was reached at once and grew some frames later", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // In one turn of the page: the frames counted are the frames after the press.
    await page.evaluate(async () => {
      document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
      for (let frame = 0; frame < 10; frame++) await new Promise(requestAnimationFrame);
      document.getElementById("guide")!.before(Object.assign(document.createElement("div"), { style: "height: 300px" }));
    });
    await expect.poll(() => off(page, "guide-tooltip")).toBeLessThan(4);
  });
});
