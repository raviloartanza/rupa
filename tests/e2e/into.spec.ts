// Into a theme and out of it (DESIGN.md, Into the theme; docs/ARCHITECTURE.md, Flight): the
// camera goes to the panel, one dark closes over the whole window, behind it the theme is
// built, and the dark lifts as the theme opens. Back, the same reversed. Turned back at any
// moment, it goes back from where it is.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { frontBox, openCanvas, report, SLOW, still } from "./gallery-page";

/** The first of the gallery, in front as it opens. */
const THEME = "sample-aurora";
const address = new RegExp(`/themes/${THEME}($|\\?)`);
const frames = `**/frame/${THEME}*`;

// Small, as every frame is drawn in software.
test.use({ viewport: { width: 420, height: 640 }, deviceScaleFactor: 1 });
test.describe.configure({ timeout: 120_000 });

/** Presses the panel in front, once the bar has drawn itself in. */
async function press(page: Page) {
  await still(page);
  // An open sheet would take the press for itself.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  return box;
}

/** A frame that is whole as soon as it comes, so that the way is as quick as it can be. It keeps
    what it is told, and how dark the window was then. */
const quick = (page: Page) =>
  page.route(frames, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html style="background:#2a6"><body><h1>Stub</h1><script>
        addEventListener("message", (event) => {
          const veil = parent.document.querySelector(".veil");
          (parent.told ||= []).push([event.data.type, veil && !veil.hidden ? Number(parent.getComputedStyle(veil).opacity) : 0]);
        });
        for (const type of ["rupa:words", "rupa:ready"]) parent.postMessage({ type }, location.origin);
      </script></body></html>`,
    }),
  );

/** A frame that does not come until it is let. */
async function held(page: Page) {
  let release = () => {};
  const waiting = new Promise<void>((done) => (release = done));
  await page.route(frames, async (route) => {
    await waiting;
    await route.continue();
  });
  return release;
}

/** How dark the window is: 0 with no veil over it, 1 under the whole of it. */
const dark = (page: Page) =>
  page.evaluate(() => {
    const veil = document.querySelector<HTMLElement>(".veil");
    return veil && !veil.hidden ? Number(getComputedStyle(veil).opacity) : 0;
  });
const whole = (page: Page) => expect.poll(() => dark(page), SLOW).toBe(1);

/** The theme's page stands, seen, with no dark over it. */
async function landed(page: Page) {
  await expect(page).toHaveURL(address, SLOW);
  await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
  await expect(page.locator(".veil")).toBeHidden({ timeout: 60_000 });
}

/** The gallery whole again, with nothing of the theme left. */
async function gallery(page: Page) {
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".carrier iframe")).toHaveCount(0, SLOW);
  await expect(page.locator(".veil")).toBeHidden(SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
}

type Moment = { at: number; veil: number; whole: boolean; over: boolean; carrier: string; path: string; inside: number };

/** Starts to note, at every frame, the dark and what is under it. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const seen: Moment[] = ((window as unknown as { seen: Moment[] }).seen = []);
    const look = () => {
      const veil = document.querySelector<HTMLElement>(".veil");
      const up = !!veil && !veil.hidden;
      const box = up ? veil.getBoundingClientRect() : null;
      // What a press at the top of the window would reach: the bar stands there.
      const top = up ? document.elementFromPoint(innerWidth / 2, 30) : null;
      seen.push({
        at: performance.now(),
        veil: up ? Number(getComputedStyle(veil).opacity) : 0,
        whole: !box || (box.left <= 0 && box.top <= 0 && box.right >= innerWidth && box.bottom >= innerHeight),
        over: !up || veil.hasAttribute("data-opening") || !!top?.closest(".veil"),
        carrier: document.querySelector<HTMLElement>(".carrier")?.dataset.state ?? "",
        path: location.pathname,
        inside: window.__rupaCanvas?.inspect().inside ?? 0,
      });
      requestAnimationFrame(look);
    };
    look();
  });
const moments = (page: Page) => page.evaluate(() => (window as unknown as { seen: Moment[] }).seen);

test("goes to the panel, darkens the whole window, and comes out of the dark in the theme", async ({ page }) => {
  await openCanvas(page);
  await watch(page);
  await press(page);
  await landed(page);
  const seen = await moments(page);
  // One dark over all, the bar under it, for as long as it is there.
  expect(seen.filter((one) => !one.whole || !one.over)).toEqual([]);
  // The camera has set out before the window is dark.
  expect(seen.find((one) => one.veil === 1)!.inside).toBeGreaterThan(0.3);
  // The address changes, and the frame shows, only under the whole dark.
  for (const one of seen) if (one.path !== "/" && one.veil < 1) expect(one.carrier, JSON.stringify(one)).toBe("full");
  expect(seen.find((one) => one.carrier !== "")!.veil).toBe(1);
  // The one frame there ever is, and the theme's page makes none of its own.
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect(page.locator(".theme-page iframe")).toHaveCount(0);
  // The keys are the theme's from the first of the light.
  await expect(page.locator(".carrier iframe")).toBeFocused();
  const { width, height } = page.viewportSize()!;
  expect(await page.locator(".carrier iframe").boundingBox()).toEqual({ x: 0, y: 0, width, height });
});

test("is one even colour at its darkest, the theme's own, from whatever place it was pressed", async ({ page }) => {
  await openCanvas(page);
  await held(page);
  await still(page);
  // At the edge of the window.
  const box = await frontBox(page);
  await page.mouse.click(Math.max(2, box.left + 4), box.top + 4);
  await whole(page);
  const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)];
  const colour = at(1, 1);
  // Nearly black.
  expect(Math.max(...colour)).toBeLessThan(40);
  for (const [x, y] of [[info.width - 2, 1], [1, info.height - 2], [info.width - 2, info.height - 2], [info.width >> 1, 30], [info.width >> 1, info.height - 40]]) expect(at(x, y), `${x},${y}`).toEqual(colour);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("opens the theme as the dark begins to lift, so that its opening is seen whole", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await press(page);
  await landed(page);
  const told = await page.evaluate(() => (window as unknown as { told: [string, number][] }).told);
  const first = (type: string) => told.find(([one]) => one === type);
  expect(first("rupa:go")).toBeDefined();
  expect(first("rupa:open")![1]).toBeGreaterThan(0.9);
});

// Fading in under a lifting dark, the frame would let the gallery through.
test("lifts the dark off the theme's page alone, whole from the first of the light", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector(".veil[data-opening]")) return;
      watch.disconnect();
      const frame = document.querySelector<HTMLElement>(".carrier iframe")!;
      (window as unknown as { under: unknown }).under = [getComputedStyle(frame).opacity, getComputedStyle(frame).visibility, getComputedStyle(frame.parentElement!).backgroundColor !== "rgba(0, 0, 0, 0)"];
    });
    watch.observe(document.body, { subtree: true, attributes: true });
  });
  await press(page);
  await landed(page);
  expect(await page.evaluate(() => (window as unknown as { under: unknown }).under)).toEqual(["1", "visible", true]);
});

test("never lifts the dark before the page is whole, and says the theme's name after a second of it", async ({ page }) => {
  await openCanvas(page);
  const release = await held(page);
  await watch(page);
  await press(page);
  // Where the name will be said is there long before it is said, or it may go untold.
  await expect(page.locator(".veil").getByRole("status")).toHaveCount(1, { timeout: 1000 });
  await whole(page);
  const name = page.locator(".veil [role=status]");
  await expect(name).toHaveText("Northlight", SLOW);
  await expect(name).toBeVisible();
  const dusk = (await moments(page)).find((one) => one.veil === 1)!.at;
  expect((await page.evaluate(() => performance.now())) - dusk).toBeGreaterThan(900);
  await expect(page.getByRole("link", { name: "Back to the gallery" })).toBeHidden();
  await page.waitForTimeout(1000);
  expect(await dark(page)).toBe(1);
  // It goes before the dark does, so that it does not lie across the theme's opening.
  const leaving = page.evaluate(
    () =>
      new Promise<number[]>((done) => {
        const veil = document.querySelector<HTMLElement>(".veil")!;
        const watch = new MutationObserver(() => {
          if (!veil.hasAttribute("data-opening")) return;
          watch.disconnect();
          const middle = veil.querySelector(".veil-middle")!;
          const to = Number(getComputedStyle(middle).opacity);
          done([to, ...middle.getAnimations().map((one) => Number(one.effect!.getTiming().duration))]);
        });
        watch.observe(veil, { attributes: true });
      }),
  );
  release();
  const [, duration] = await leaving;
  expect(duration).toBeLessThan(450);
  await landed(page);
});

// On a slow line the frame may be whole before the theme's page is there: with no page, there
// would be no dock and no key to go back by.
test("never lifts the dark before the theme's page has come", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  let release = () => {};
  const waiting = new Promise<void>((done) => (release = done));
  await page.route(new RegExp(`/themes/${THEME}\\?_rsc=`), async (route) => {
    await waiting;
    await route.continue();
  });
  await press(page);
  await whole(page);
  await page.waitForTimeout(1500);
  expect(await dark(page)).toBe(1);
  await expect(page.locator(".theme-page")).toHaveCount(0);
  release();
  await landed(page);
});

test("says no name where the theme is whole at once", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await page.evaluate(() => {
    const said: string[] = ((window as unknown as { names: string[] }).names = []);
    new MutationObserver(() => {
      const name = document.querySelector(".veil [role=status]")?.textContent;
      if (name) said.push(name);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await press(page);
  await landed(page);
  expect(await page.evaluate(() => (window as unknown as { names: string[] }).names)).toEqual([]);
});

test("offers the way back from a dark that lasts ten seconds, and takes it", async ({ page }) => {
  await openCanvas(page);
  await held(page);
  await press(page);
  await whole(page);
  const back = page.locator(".veil").getByRole("link", { name: "Back to the gallery" });
  await expect(back).toBeVisible({ timeout: 20_000 });
  await back.click();
  await gallery(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("shows a theme whose frame never answers, after its patience, and goes back from it", async ({ page }) => {
  await openCanvas(page);
  await page.route(frames, () => {});
  await press(page);
  await expect(page).toHaveURL(address, SLOW);
  await whole(page);
  await expect(page.locator(".veil")).toBeHidden({ timeout: 45_000 });
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("darkens on while the thread is held for half a second", async ({ page }) => {
  await openCanvas(page);
  await held(page);
  const client = await page.context().newCDPSession(page);
  const shots: { at: number; data: string }[] = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    shots.push({ at: metadata.timestamp! * 1000, data });
    void client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await client.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await still(page);
  // Held once the dark has begun to close, for as long as a phone takes to read a large script.
  await page.evaluate(() => {
    const times: number[] = ((window as unknown as { times: number[] }).times = []);
    new MutationObserver((_, watch) => {
      const veil = document.querySelector<HTMLElement>(".veil");
      if (!veil || veil.hidden || !veil.getAnimations().length) return;
      watch.disconnect();
      // Set to where it begins to close, however long a frame is here, so that it has far to go;
      // handed to the compositor with a frame, and the thread held after it.
      for (const one of veil.getAnimations()) one.currentTime = Number(one.effect!.getTiming().delay) + 20;
      const hold = () => {
        times.push(Date.now());
        const from = performance.now();
        while (performance.now() - from < 500);
        times.push(Date.now());
      };
      requestAnimationFrame(() => requestAnimationFrame(hold));
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  await press(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { times: number[] }).times.length), SLOW).toBe(2);
  await client.send("Page.stopScreencast");
  const [from, to] = await page.evaluate(() => (window as unknown as { times: number[] }).times);
  const during = shots.filter((shot) => shot.at > from + 30 && shot.at < to - 10).sort((a, b) => a.at - b.at);
  expect(during.length).toBeGreaterThan(2);
  const lightness = await Promise.all(during.map(async (shot) => (await sharp(Buffer.from(shot.data, "base64")).greyscale().stats()).channels[0].mean));
  expect(lightness[0] - lightness.at(-1)!, lightness.join(" ")).toBeGreaterThan(5);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("turned back before it is dark, goes back from where it is, with no theme's page and no address", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await still(page);
  await watch(page);
  // Turned as the camera is on its way and the dark has yet to close.
  await page.evaluate(() => {
    const look = () => {
      const veil = document.querySelector<HTMLElement>(".veil");
      if (!veil || veil.hidden) return requestAnimationFrame(look);
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      (window as unknown as { turned: number }).turned = performance.now();
    };
    look();
  });
  await press(page);
  await page.waitForFunction(() => (window as unknown as { turned?: number }).turned);
  await gallery(page);
  const seen = await moments(page);
  expect(seen.filter((one) => one.path !== "/" || one.carrier !== "")).toEqual([]);
  expect(Math.max(...seen.map((one) => one.veil))).toBeLessThan(1);
  // And the next press is taken.
  await press(page);
  await landed(page);
});

test("turned back in the dark, brings the gallery out of it, and the next press is taken", async ({ page }) => {
  await openCanvas(page);
  const release = await held(page);
  const box = await press(page);
  await whole(page);
  await expect(page).toHaveURL(address, SLOW);
  await page.keyboard.press("Escape");
  await gallery(page);
  const after = await frontBox(page);
  expect(Math.abs(after.left - box.left)).toBeLessThan(2);
  expect(Math.abs(after.width - box.width)).toBeLessThan(2);
  release();
  await press(page);
  await landed(page);
});

// The dark is over the whole window: what the keyboard would reach behind it is not seen.
test("keeps the keyboard from the gallery behind the dark, on the way in and out", async ({ page }) => {
  await openCanvas(page);
  const release = await held(page);
  await still(page);
  await page.evaluate(() => {
    const reached: string[] = ((window as unknown as { reached: string[] }).reached = []);
    addEventListener(
      "focusin",
      (event) => {
        const veil = document.querySelector<HTMLElement>(".veil");
        const at = event.target as Element;
        if (veil && !veil.hidden && !veil.hasAttribute("data-opening") && at.closest(".gallery")) reached.push(at.outerHTML.slice(0, 80));
      },
      true,
    );
  });
  const reached = () => page.evaluate(() => (window as unknown as { reached: string[] }).reached);
  const link = page.locator(`.gallery a[data-slug="${THEME}"]`);
  await link.focus();
  await page.keyboard.press("Enter");
  await whole(page);
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  expect(await reached()).toEqual([]);
  // Turned back, the panel has the focus again.
  await page.keyboard.press("Escape");
  await gallery(page);
  await expect(link).toBeFocused();
  release();
  await page.keyboard.press("Enter");
  await landed(page);
  await page.goBack();
  await expect(page.locator(".veil")).toBeVisible(SLOW);
  do await page.keyboard.press("Tab");
  while (await page.locator(".veil:not([data-opening])").isVisible());
  await gallery(page);
  expect(await reached()).toEqual([]);
});

// The theme's page stands in the document a moment before it listens for keys, and the
// gallery's page, gone from it, a moment longer than that. A busy device makes it long.
test("turns back at a key pressed the moment the theme's page comes", async ({ page }) => {
  await openCanvas(page);
  await page.evaluate(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector(".theme-page")) return;
      watch.disconnect();
      (window as unknown as { keyed: boolean }).keyed = true;
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    watch.observe(document.body, { subtree: true, childList: true });
  });
  await press(page);
  await page.waitForFunction(() => (window as unknown as { keyed?: boolean }).keyed);
  await gallery(page);
});

for (const [by, back] of [
  ["its link", (page: Page) => page.getByRole("link", { name: "Back to the gallery" }).click()],
  ["the browser's own button", (page: Page) => page.evaluate(() => history.back())],
] as const) {
  test(`goes back by ${by}: into the dark, and out of it to where the gallery was left`, async ({ page }) => {
    await openCanvas(page);
    await quick(page);
    const box = await press(page);
    await landed(page);
    await watch(page);
    await back(page);
    await gallery(page);
    const seen = await moments(page);
    expect(seen.filter((one) => !one.whole)).toEqual([]);
    // Nothing of the theme's page goes before the window is dark.
    const gone = seen.findIndex((one) => one.carrier === "");
    expect(seen[gone - 1].veil).toBeGreaterThan(0.9);
    expect(Math.max(...seen.map((one) => one.veil))).toBe(1);
    // The camera is on its way back as it comes out of the dark.
    expect(seen.some((one) => one.veil > 0 && one.veil < 1 && one.path === "/" && one.carrier === "" && one.inside > 0 && one.inside < 1)).toBe(true);
    const after = await frontBox(page);
    expect(Math.abs(after.left - box.left)).toBeLessThan(2);
    expect(Math.abs(after.width - box.width)).toBeLessThan(2);
  });
}

// Among the panels a search has gathered, the way is the same, and leads back to them.
test("goes in from among gathered panels, and comes back to them where they stood", async ({ page }) => {
  await openCanvas(page, { address: "/?q=northlight" });
  await quick(page);
  const box = await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/\?q=northlight$/, SLOW);
  await expect(page.locator(".carrier iframe")).toHaveCount(0, SLOW);
  await expect(page.locator(".veil")).toBeHidden(SLOW);
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await still(page);
  const after = await frontBox(page);
  expect(Math.abs(after.left - box.left)).toBeLessThan(2);
  expect(Math.abs(after.top - box.top)).toBeLessThan(2);
  expect(Math.abs(after.width - box.width)).toBeLessThan(2);
});

test("stands in the gallery at once where the browser drew a transition of its own", async ({ page }) => {
  // As for a swipe on an iPhone.
  await page.addInitScript(() => Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get: () => true }));
  await openCanvas(page);
  await quick(page);
  await press(page);
  await landed(page);
  await watch(page);
  await page.evaluate(() => history.back());
  await gallery(page);
  expect(Math.max(...(await moments(page)).map((one) => one.veil))).toBe(0);
  await press(page);
  await landed(page);
});

test("turned again on the way back, goes in after all, to the same page", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await page.waitForFunction(() => location.pathname === "/" && !document.querySelector<HTMLElement>(".veil")?.hidden);
  await page.evaluate(() => history.forward());
  await landed(page);
  await expect(page.locator("iframe")).toHaveCount(1);
});

// Forward, the theme's page stands at once, under the way in: its keys turn that way back as the
// gallery's would.
test("turned back on the way forward, goes back from where it is, with no dark", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  await watch(page);
  await page.evaluate(() => {
    const look = () => {
      if (!document.querySelector(".theme-page") || (window.__rupaCanvas!.inspect().inside === 0)) return requestAnimationFrame(look);
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    };
    look();
    history.forward();
  });
  await expect.poll(async () => (await moments(page)).some((one) => one.path !== "/"), SLOW).toBe(true);
  await gallery(page);
  expect(Math.max(...(await moments(page)).map((one) => one.veil))).toBeLessThan(1);
});

test("takes one panel at a time: a press on another on the way is not taken", async ({ page }) => {
  await openCanvas(page);
  await quick(page);
  await still(page);
  const { slabs, front } = await report(page);
  const { width, height } = page.viewportSize()!;
  // The middle of what is seen of another panel.
  const other = slabs
    .filter((slab) => slab.slug !== front && !slab.ghost)
    .map(({ quad }) => {
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      const [left, right] = [Math.max(0, Math.min(...xs)), Math.min(width, Math.max(...xs))];
      const [top, bottom] = [Math.max(0, Math.min(...ys)), Math.min(height, Math.max(...ys))];
      return right - left > 8 && bottom - top > 8 ? { x: (left + right) / 2, y: (top + bottom) / 2 } : null;
    })
    .find((point) => point)!;
  await press(page);
  await page.mouse.click(other.x, other.y);
  await landed(page);
  await expect(page.locator("iframe")).toHaveCount(1);
});

test("goes by the dark alone, with no zoom, where less motion is asked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openCanvas(page);
  await quick(page);
  await watch(page);
  await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  const seen = await moments(page);
  expect(Math.max(...seen.map((one) => one.inside))).toBe(0);
  expect(Math.max(...seen.map((one) => one.veil))).toBe(1);
});

// The grid: on a device that saves data, and under a filter on a device without the canvas. The
// page moves towards the pressed panel, and the dark is the same.
/** How much larger than it is laid out the grid stands. */
const nearer = (page: Page) => page.locator(".gallery main").evaluate((main) => new DOMMatrix(getComputedStyle(main).transform).a);

const saving = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));

test("goes towards the grid's panel, into the same dark and out of it, and fetches no video on a device that saves data", async ({ page }) => {
  await saving(page);
  await quick(page);
  const videos: string[] = [];
  page.on("request", (request) => /\.mp4$/.test(request.url()) && videos.push(request.url()));
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
  const link = page.locator(`a[data-slug="${THEME}"]`);
  await link.click();
  await expect.poll(() => nearer(page), SLOW).toBeGreaterThan(1.05);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".veil")).toBeHidden(SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  expect(await nearer(page)).toBe(1);
  await expect(page.locator(".carrier iframe")).toHaveCount(0);
  expect(videos).toEqual([]);
});

// Come back to where it was left, to the pixel; come to by the theme's address, the panel is
// brought into the window.
for (const byAddress of [false, true]) {
  test(`comes back to a panel far down the grid, the theme ${byAddress ? "opened by its address" : "pressed there"}`, async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
    const link = page.locator(".gallery .themes a[data-slug]").last();
    const panel = link.locator(".picture-box");
    let left: number | null = null;
    if (byAddress) await page.goto((await link.getAttribute("href"))!);
    else {
      await panel.evaluate((box) => box.scrollIntoView({ block: "center", behavior: "instant" }));
      left = (await panel.boundingBox())!.y;
      await link.click();
    }
    await expect(page.locator(".veil")).toBeHidden({ timeout: 60_000 });
    await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await expect(page).toHaveURL(/\/$/, SLOW);
    await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
    await expect(page.locator(".veil")).toBeHidden(SLOW);
    // The dark is gone before the page has drawn back all the way.
    if (left !== null) await expect.poll(async () => Math.abs((await panel.boundingBox())!.y - left!), SLOW).toBeLessThan(2);
    const at = (await panel.boundingBox())!;
    const { height } = page.viewportSize()!;
    expect(at.y).toBeLessThan(height);
    expect(at.y + at.height).toBeGreaterThan(0);
  });
}

// The dark is of the look last chosen, kept beside it, and the frame is asked for in that look.
test("darkens to the dark of the look last chosen, and asks for the frame in it", async ({ page }) => {
  const colour = "oklch(0.15 0.03 20)";
  await openCanvas(page, { storage: { "rupa.seen": "1", [`rupa.look.${THEME}`]: "palette=rose", [`rupa.dark.${THEME}`]: colour } });
  await held(page);
  await press(page);
  await whole(page);
  await expect(page.locator(".veil")).toHaveCSS("background-color", colour);
  await expect(page.locator(".carrier iframe")).toHaveAttribute("src", `/frame/${THEME}?palette=rose`);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("opens a theme's address on the theme's ground, with no dark, the frame unseen until its words", async ({ page }) => {
  const release = await held(page);
  await page.addInitScript((theme) => localStorage.setItem(`rupa.look.${theme}`, "palette=rose"), THEME);
  await page.goto(`/themes/${THEME}`, { waitUntil: "domcontentloaded" });
  const stage = page.locator(".theme-page .stage");
  await expect(page.locator(".carrier iframe")).toHaveCount(1, SLOW);
  await expect(page.locator(".carrier iframe")).toHaveCSS("opacity", "0");
  await expect(page.locator(".carrier iframe")).toHaveAttribute("src", `/frame/${THEME}?palette=rose`);
  await expect(page.locator(".veil")).toHaveCount(0);
  await expect(page.locator("video")).toHaveCount(0);
  expect(await stage.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  release();
  await expect(page.locator(".carrier iframe")).toHaveCSS("opacity", "1", { timeout: 60_000 });
});

// What the owner reads from a device of their own, on a staging address only.
test("writes how long the way in took on a theme's page, where a staging address asks", async ({ page }) => {
  await openCanvas(page, { address: "http://staging-rupa.localhost:3100/?trace" });
  await press(page);
  await landed(page);
  await expect(page.locator("#rupa-trace")).toContainText(/in: dark \d+ ms, ready \d+ ms, light \d+ ms, \d+ late frames before the dark, longest \d+ ms/, SLOW);
});

// A keyboard reaches the panels while the canvas is still being built, and a slow device shows
// them: the canvas that comes then has no way back to make, and leaves the way in alone.
test("goes on into a theme pressed before the canvas was built", async ({ page }) => {
  // The theme's page is held back until the canvas stands, as a slow line would.
  let release = () => {};
  const waiting = new Promise<void>((done) => (release = done));
  await page.route(`**/themes/${THEME}*`, async (route) => {
    await waiting;
    await route.continue();
  });
  await page.addInitScript((slug) => {
    if (window !== window.top) return;
    window.__rupaGraphicsCard = true;
    window.__rupaGovernor = false;
    localStorage.setItem("rupa.seen", "1");
    const watch = new MutationObserver(() => {
      const link = document.querySelector<HTMLElement>(`.gallery[data-view="coming"] a[data-slug="${slug}"]`);
      if (!link) return;
      watch.disconnect();
      link.click();
    });
    watch.observe(document, { subtree: true, childList: true, attributes: true });
  }, THEME);
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  release();
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
});
