// What the way to a room rests on (docs/ARCHITECTURE.md, The way to a room): the true heights are
// learnt while the page rests; the landing waits for no browser, neither for a view transition on
// a laptop nor for a fade on a tablet and a phone; and what the visitor does ends it at once. The
// walk through every guide, frame by frame, is in guide-walk.spec.ts.
import { expect, test, type Frame, type Page } from "@playwright/test";
import { ready } from "./frame-page";

const narrow = (page: Page) => page.viewportSize()!.width < 1024;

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

/** A browser whose fades never say that they have ended. */
const neverEnds = () => {
  const own = Element.prototype.animate;
  Element.prototype.animate = function (...all) {
    const made = own.apply(this, all);
    Object.defineProperty(made, "finished", { value: new Promise(() => {}) });
    return made;
  };
};

/** How far a room stands from where the way leaves it. */
const off = (on: Page | Frame, id: string) =>
  on.evaluate((id) => {
    const room = document.getElementById(id)!;
    const top = room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop);
    return Math.abs(Math.min(top, document.documentElement.scrollHeight - innerHeight - scrollY));
  }, id);
/** How strongly a room is seen. */
const seen = (on: Page | Frame, id: string) =>
  on.evaluate((id) => {
    let strength = 1;
    for (let one: Element | null = document.getElementById(id); one; one = one.parentElement) strength *= Number(getComputedStyle(one).opacity);
    return strength;
  }, id);
const press = (on: Page | Frame, id: string) => on.evaluate((id) => document.querySelector<HTMLElement>(`.guide-contents a[href="#${id}"]`)!.click(), id);

test("learns the true heights while the page rests, of the guide and of what stands before it", async ({ page }) => {
  test.slow();
  await page.goto("/frame/kinetic-type");
  await ready(page);
  // Everything this page skips while out of sight: the parts of its story and the guide's rooms.
  const unlearnt = () =>
    page.evaluate(
      () => [...document.querySelectorAll<HTMLElement>(".story > section:nth-child(n + 2), .found, .room")].filter((one) => !one.style.containIntrinsicBlockSize).length,
    );
  await expect.poll(unlearnt, { timeout: 30_000 }).toBe(0);
  const length = () => page.evaluate(() => document.documentElement.scrollHeight);
  const skipped = await length();
  await page.addStyleTag({ content: "*, *::before, *::after { content-visibility: visible !important }" });
  expect(Math.abs((await length()) - skipped), "the page's length with everything drawn").toBeLessThanOrEqual(2);
});

test.describe("inside a theme's page", () => {
  /** The theme's page, and the frame in it, with whatever a browser is to do laid on that. */
  async function open(page: Page, address = "/themes/sample-aurora", browsers: (() => void)[] = []) {
    await page.goto(address);
    await expect(page.frameLocator(".theme-page iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
    const frame = page.frames().find((frame) => frame.url().includes("/frame/"))!;
    for (const browser of browsers) await frame.evaluate(browser);
    return frame;
  }

  test("is there though the browser never calls back, and asks for no view transition on a tablet and a phone", async ({ page }) => {
    const frame = await open(page, undefined, [neverCallsBack]);
    await page.getByRole("button", { name: "Components" }).click();
    await expect.poll(() => off(frame, "guide"), { timeout: 10_000 }).toBeLessThan(2);
    await expect(frame.locator("html")).not.toHaveAttribute("data-going", /.*/);
    expect(await frame.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(narrow(page) ? 0 : 1);
  });

  test("is there and shown though a fade never ends", async ({ page }) => {
    test.skip(!narrow(page), "a laptop melts and does not fade");
    const frame = await open(page, undefined, [neverEnds]);
    await page.getByRole("button", { name: "Components" }).click();
    await expect.poll(() => off(frame, "guide"), { timeout: 10_000 }).toBeLessThan(2);
    await expect.poll(() => seen(frame, "guide")).toBe(1);
    await expect(frame.locator("html")).not.toHaveAttribute("data-going", /.*/);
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
      await expect.poll(() => off(plain, "guide"), { timeout: 10_000 }).toBeLessThan(2);
      await expect(page.locator("#rupa-trace")).toHaveCount(0);
      await expect(plain.locator("#rupa-trace")).toHaveCount(0);
    }
  });
});

test.describe("on the fixture's own page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/frame/fixture");
    await ready(page);
    // As Safari, which does not hold the place by itself when the page grows above it.
    await page.addStyleTag({ content: "html { overflow-anchor: none }" });
  });
  const grow = () => document.getElementById("guide")!.before(Object.assign(document.createElement("div"), { style: "height: 300px" }));

  test("comes to rest at its place, though it grew late in the melt", async ({ page }) => {
    test.skip(narrow(page), "a tablet and a phone fade and do not melt");
    await press(page, "guide-tooltip");
    // Half way through the melt.
    await page.waitForFunction(() => document.getAnimations().some((flight) => (flight.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition") && Number(flight.currentTime) > 200));
    await page.evaluate(grow);
    await expect(page.locator("html")).not.toHaveAttribute("data-going", /.*/);
    await expect.poll(() => off(page, "guide-tooltip")).toBeLessThan(2);
  });

  test("is shown only at its place, though it grew while it could not be seen", async ({ page }) => {
    test.skip(!narrow(page), "a laptop melts and does not fade");
    const shown = await page.evaluate(async () => {
      const room = document.getElementById("guide-tooltip")!;
      const strength = () => {
        let all = 1;
        for (let one: Element | null = room; one; one = one.parentElement) all *= Number(getComputedStyle(one).opacity);
        return all;
      };
      const frame = () => new Promise(requestAnimationFrame);
      document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
      while (strength() > 0) await frame();
      document.getElementById("guide")!.before(Object.assign(document.createElement("div"), { style: "height: 300px" }));
      while (strength() === 0) await frame();
      return room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop);
    });
    expect(Math.abs(shown)).toBeLessThanOrEqual(1);
  });

  test("stays at its place when it was reached at once and grew some frames later", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // In one turn of the page: the frames counted are the frames after the press.
    await page.evaluate(async () => {
      document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
      for (let frame = 0; frame < 10; frame++) await new Promise(requestAnimationFrame);
      document.getElementById("guide")!.before(Object.assign(document.createElement("div"), { style: "height: 300px" }));
    });
    await expect.poll(() => off(page, "guide-tooltip")).toBeLessThan(2);
  });

  test("learns what it has to at a press a few at a time, behind the faded page", async ({ page }) => {
    test.skip(!narrow(page), "a laptop learns inside its view transition, in one");
    const most = await page.evaluate(async () => {
      let most = 0;
      // What one task draws is told in one go.
      new MutationObserver((changes) => {
        const drawn = new Set(changes.map((one) => one.target as HTMLElement).filter((one) => one.style.contentVisibility === "visible"));
        most = Math.max(most, drawn.size);
      }).observe(document.getElementById("guide")!, { subtree: true, attributes: true, attributeFilter: ["style"] });
      // Another size of type: no height learnt holds any longer.
      document.documentElement.style.fontSize = "17px";
      document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
      while ("going" in document.documentElement.dataset) await new Promise(requestAnimationFrame);
      return most;
    });
    expect(most, "none was drawn").toBeGreaterThan(0);
    expect(most, "drawn in one task").toBeLessThanOrEqual(3);
  });

  test("is ended at once by a wheel on a tablet and a phone, there and shown", async ({ page }) => {
    test.skip(!narrow(page), "a laptop's melt is ended by its browser");
    // Held from ending by itself, so that the wheel is what ends it.
    await page.evaluate(neverEnds);
    const state = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
      await new Promise(requestAnimationFrame);
      dispatchEvent(new WheelEvent("wheel"));
      const room = document.getElementById("guide-tooltip")!;
      let strength = 1;
      for (let one: Element | null = room; one; one = one.parentElement) strength *= Number(getComputedStyle(one).opacity);
      return { going: "going" in document.documentElement.dataset, strength, top: room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop) };
    });
    expect(state.going).toBe(false);
    expect(state.strength).toBe(1);
    expect(Math.abs(state.top)).toBeLessThanOrEqual(1);
  });
});
