// Kinetic Type's own page: the days turned, a seat taken, and what the keyboard keeps.
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

/** The sheet in use: the others are inert, and hidden once the one that comes has covered them. */
const shown = (page: Page) => page.locator("[data-poster] [data-view]:not([data-off]):not([inert])");

test.beforeEach(async ({ page }) => {
  await page.goto("/frame/kinetic-type");
  await ready(page);
});

test("turns the day by keyboard, and the keyboard goes with the page", async ({ page }) => {
  await shown(page).getByRole("button", { name: "Fri 11" }).focus();
  await page.keyboard.press("Enter");

  await expect(shown(page)).toHaveAttribute("data-view", "fri");
  await expect(shown(page).getByRole("button", { name: "Fri 11" })).toBeFocused();
  await expect(shown(page).getByRole("button", { name: "Fri 11" })).toHaveAttribute("aria-pressed", "true");
});

test("leaves no stand-in behind a press made while the face is still measured", async ({ page }) => {
  await shown(page).getByRole("button", { name: "Fri 11" }).click();

  await expect(page.locator("[data-poster]")).toHaveAttribute("data-drawn", "", { timeout: 20_000 });
});

/** How tall each letter of the poster stood when first drawn, against how tall it stands at rest. */
async function opening(page: Page, meanwhile?: () => Promise<void>) {
  await page.addInitScript(() => {
    new MutationObserver((_, watch) => {
      const letters = [...document.querySelectorAll("[data-poster] > [data-view]:not([data-off]) > .letters > span")];
      if (!letters.length) return;
      watch.disconnect();
      (window as unknown as { first: number[] }).first = letters.map((one) => one.getBoundingClientRect().height);
    }).observe(document, { subtree: true, childList: true });
  });
  await page.reload();
  await ready(page);
  await meanwhile?.();
  await page.waitForFunction(() => "first" in window, null, { timeout: 30_000 });
  await page.waitForTimeout(2500);
  return page.evaluate(() => {
    const letters = [...document.querySelectorAll("[data-poster] > [data-view]:not([data-off]) > .letters > span")];
    return letters.map((one, i) => (window as unknown as { first: number[] }).first[i] / one.getBoundingClientRect().height);
  });
}

test("sets the word for the first time letter by letter, each rising from its line", async ({ page }) => {
  const shares = await opening(page);

  // The last to rise still lies flat when the first is drawn.
  expect(Math.min(...shares), shares.join(" ")).toBeLessThan(0.3);
});

test("keeps the opening for a page that was loaded behind another tab", async ({ page }) => {
  // Hidden while it loads, then looked at.
  await page.addInitScript(() => {
    let behind = true;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => behind });
    (window as unknown as { look: () => void }).look = () => {
      behind = false;
      document.dispatchEvent(new Event("visibilitychange"));
    };
  });
  const shares = await opening(page, async () => {
    await page.waitForTimeout(3000);
    expect(await page.evaluate(() => "first" in window), "set before anyone looks").toBe(false);
    await page.evaluate(() => (window as unknown as { look: () => void }).look());
  });

  expect(Math.min(...shares), shares.join(" ")).toBeLessThan(0.3);
});

// Flown into from the gallery, the frame loads under the camera: what it would open with
// there, nobody would see.
test("keeps the opening until the page that holds it lets the page be seen", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, watch) => {
      const letters = [...document.querySelectorAll("[data-poster] > [data-view]:not([data-off]) > .letters > span")];
      if (!letters.length) return;
      watch.disconnect();
      (window as unknown as { first: number[] }).first = letters.map((one) => one.getBoundingClientRect().height);
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto("/");
  await page.evaluate(() => {
    const said: unknown[] = [];
    Object.assign(window, { said });
    window.addEventListener("message", (event) => said.push(event.data));
    const iframe = document.body.appendChild(document.createElement("iframe"));
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    iframe.src = "/frame/kinetic-type";
  });
  const said = () => page.evaluate(() => (window as unknown as { said: { type: string }[] }).said.map((message) => message.type));
  await expect.poll(said, { timeout: 30_000 }).toContain("rupa:words");
  const inside = page.frames()[1];
  await page.waitForTimeout(2000);
  expect(await inside.evaluate(() => "first" in window), "set before anyone looks").toBe(false);
  const tell = (type: string) => page.evaluate((type) => document.querySelector("iframe")!.contentWindow!.postMessage({ type }, location.origin), type);
  await tell("rupa:go");
  await expect.poll(said, { timeout: 30_000 }).toContain("rupa:ready");
  await page.waitForTimeout(1000);
  expect(await inside.evaluate(() => "first" in window), "set before it is seen").toBe(false);
  await tell("rupa:open");
  await inside.waitForFunction(() => "first" in window, null, { timeout: 30_000 });
  await page.waitForTimeout(2500);
  const shares = await inside.evaluate(() => {
    const letters = [...document.querySelectorAll("[data-poster] > [data-view]:not([data-off]) > .letters > span")];
    return letters.map((one, i) => (window as unknown as { first: number[] }).first[i] / one.getBoundingClientRect().height);
  });
  expect(Math.min(...shares), shares.join(" ")).toBeLessThan(0.3);
});

// The face the word is set in is measured in small steps, which on a slow device go on well
// after the page stands. Told it is seen before that, the word would stand in a stand-in, fold
// away, and only then rise.
test("has its word measured before it says it is ready, so that its letters rise at once", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the slow device is Chromium's to play");
  test.slow();
  await page.goto("/");
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => {
    const iframe = document.body.appendChild(document.createElement("iframe"));
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    window.addEventListener("message", (event) => {
      if (event.data?.type === "rupa:words") iframe.contentWindow!.postMessage({ type: "rupa:go" }, location.origin);
      if (event.data?.type !== "rupa:ready") return;
      iframe.contentWindow!.postMessage({ type: "rupa:open" }, location.origin);
      // A quarter of a second on, which is less than the measuring takes on such a device.
      window.setTimeout(() => Object.assign(window, { drawn: !!iframe.contentDocument!.querySelector("[data-drawn]") }), 250);
    });
    iframe.src = "/frame/kinetic-type";
  });
  await page.waitForFunction(() => "drawn" in window, null, { timeout: 60_000 });
  expect(await page.evaluate(() => (window as unknown as { drawn: boolean }).drawn)).toBe(true);
});

test("shows the word standing under reduced motion, without an opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shares = await opening(page);

  expect(Math.min(...shares), shares.join(" ")).toBeGreaterThan(0.97);
});

test("counts a seat taken wherever it is told", async ({ page }) => {
  const seat = shown(page).locator("[data-seat]").first();
  // Both labels lie on the key; only the one that is seen is read out.
  await expect(seat).toHaveAccessibleName("Take a seat");
  await seat.click();

  await expect(seat).toHaveAccessibleName("Seat is yours");
  await expect(seat).toHaveAttribute("aria-pressed", "true");
  await expect(shown(page).locator("[data-seats]")).toHaveText("1");
  await expect(shown(page).locator("[data-left]").first()).toHaveText("5 left");
  await expect(page.locator("[data-free-all]")).toHaveText("623");
});

test("sets the two labels of a seat key on one another, at its left edge", async ({ page }) => {
  const seat = shown(page).locator("[data-seat]").first();
  const corner = (one: Element) => [Math.round(one.getBoundingClientRect().left), Math.round(one.getBoundingClientRect().top)];

  const [take, mine] = await seat.locator("span").evaluateAll((spans) => spans.map((one) => [Math.round(one.getBoundingClientRect().left), Math.round(one.getBoundingClientRect().top)]));
  expect(mine).toEqual(take);
  expect(take[0]).toBe((await seat.evaluate(corner))[0]);
});

test("opens the choices of a select beneath its line, as its room says", async ({ page }) => {
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  const select = page.locator("#guide-select .room-stage select");
  // Half way down the window there is room on both sides, and a browser left to itself takes the larger.
  // The guide above takes its own heights as it comes into sight, which moves the page: so again,
  // until the line stays where it was put.
  await expect
    .poll(() =>
      select.evaluate(async (one) => {
        one.scrollIntoView({ block: "center" });
        await new Promise((done) => setTimeout(done, 300));
        const box = one.getBoundingClientRect();
        return Math.abs(box.top + box.height / 2 - innerHeight / 2);
      }),
    )
    .toBeLessThan(4);
  await select.click();

  await expect.poll(() => select.evaluate((one: HTMLSelectElement) => Math.round(one.options[0].getBoundingClientRect().top - one.getBoundingClientRect().bottom))).toBeGreaterThanOrEqual(0);
});

test("rests all that moves by itself with Pause, and still turns the day", async ({ page }) => {
  // Pause is told by the page that holds the frame, so one is made to hold it.
  await page.goto("/");
  await page.evaluate(() => {
    const iframe = document.body.appendChild(document.createElement("iframe"));
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    iframe.src = "/frame/kinetic-type";
  });
  await expect.poll(() => page.frames().length).toBe(2);
  const inside = page.frames()[1];
  await ready(inside);
  const sheet = inside.locator("[data-poster] [data-view]:not([data-off]):not([inert])");
  const playing = () => inside.evaluate(() => document.getAnimations().filter((one) => one.playState === "running" && one.effect?.getTiming().iterations === Infinity).length);
  const word = () => sheet.locator(".letters > span").evaluateAll((letters) => letters.map((one) => (one as HTMLElement).style.cssText).join());

  // The word stands in a stand-in until its face is measured, and is set anew once when that comes.
  await expect.poll(word, { timeout: 30_000 }).toContain("Roboto Flex");

  await page.evaluate(() => document.querySelector("iframe")!.contentWindow!.postMessage({ type: "rupa:pause", paused: true }, window.location.origin));
  await expect.poll(playing).toBe(0);
  // What is on its way, the opening included, takes a second at most to arrive.
  await page.waitForTimeout(1500);
  const stood = await word();
  await page.waitForTimeout(500);
  expect(await word()).toBe(stood);

  await sheet.getByRole("button", { name: "Fri 11" }).click();
  await expect(sheet).toHaveAttribute("data-view", "fri");
});

test("offers its clock to the recorder: nothing that began at the start is left waiting", async ({ page }) => {
  // As the recorder opens it (scripts/record.mts). An animation that begins in a room not yet in
  // sight never ends, and the frame waits for every one before it offers its clock.
  await page.addInitScript(() => (window.rupaHeld = true));
  await page.goto("/frame/kinetic-type");
  await ready(page);
});

test("gives the words of the small examples their room", async ({ page }) => {
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  // The question of the small dialog stands clear of its keys.
  const sample = page.locator("#guide-dialog .room-states dialog").first();
  await sample.scrollIntoViewIfNeeded();
  const clear = await sample.evaluate((one) => one.querySelector("button")!.getBoundingClientRect().top - one.querySelector("h4")!.getBoundingClientRect().bottom);
  expect(clear).toBeGreaterThanOrEqual(12);

  // A choice of the small open select stands in the middle of its line, not on the rule above.
  const choice = page.locator("#guide-select .room-states .menu-item").first();
  await choice.scrollIntoViewIfNeeded();
  const off = await choice.evaluate((one) => {
    const words = document.createRange();
    words.selectNodeContents(one);
    const text = words.getBoundingClientRect();
    const line = one.getBoundingClientRect();
    return Math.abs(text.top - line.top - (line.bottom - text.bottom));
  });
  expect(off).toBeLessThanOrEqual(3);
});

test("rings a focused key of a row clear of the word beside it", async ({ page }) => {
  for (const row of ["[data-poster] .segments", "#guide-segmented .room-stage .segments"]) {
    if (row.startsWith("#guide")) {
      await page.goto("/frame/kinetic-type/docs");
      await ready(page);
    }
    const keys = page.locator(row).locator(".segment");
    await keys.first().scrollIntoViewIfNeeded();
    await keys.first().focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(keys.first()).toBeFocused();
    // From the ring's outer edge to where the next word begins.
    const clear = await keys.first().evaluate((one) => {
      const style = getComputedStyle(one);
      const ring = one.getBoundingClientRect().right + parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
      const words = document.createRange();
      words.selectNodeContents(one.nextElementSibling!.firstChild!);
      return words.getBoundingClientRect().left - ring;
    });
    expect(clear).toBeGreaterThan(1);
  }
});

test("keeps the same room between two words of a segmented control, whichever is heavy", async ({ page }) => {
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  const group = page.locator('#guide-segmented [data-part="segmented"]').first();
  await group.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  const rooms = () =>
    group.evaluate((one) => {
      const words = [...one.querySelectorAll(".segment")].map((segment) => {
        const word = document.createRange();
        word.selectNodeContents(segment.firstChild!);
        return word.getBoundingClientRect();
      });
      return words.slice(1).map((word, i) => Math.round(word.left - words[i].right));
    });
  const seen = [await rooms()];
  for (const chosen of [1, 2, 0]) {
    await group.locator(".segment").nth(chosen).click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(800);
    seen.push(await rooms());
  }
  expect(Math.max(...seen.flat()) - Math.min(...seen.flat()), JSON.stringify(seen)).toBeLessThanOrEqual(1);
});

test("sets the guide's navigation on one line on a laptop", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a laptop's line");
  await page.goto("/frame/kinetic-type/docs");
  await ready(page);
  const tops = await page.locator('#guide-navigation .room-stage .place').evaluateAll((places) => places.map((one) => Math.round(one.getBoundingClientRect().top)));
  expect(tops.length).toBeGreaterThan(2);
  expect(new Set(tops).size, tops.join(" ")).toBe(1);
});
