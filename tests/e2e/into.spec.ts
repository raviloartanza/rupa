// Into a theme and out of it, by the living page itself (DESIGN.md, Into the theme; docs/
// ARCHITECTURE.md, Flight): the page grows out of its panel while the panel is still small and
// goes back into it, with no plain ground between the two, and it grows on even while the
// thread is busy with loading it.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { frontBox, openCanvas, report, SLOW, still } from "./gallery-page";

/** The first of the gallery, in front as it opens. */
const THEME = "sample-aurora";
const address = new RegExp(`/themes/${THEME}($|\\?)`);

// Small, as every frame is drawn in software.
test.use({ viewport: { width: 420, height: 640 }, deviceScaleFactor: 1 });

/** Presses the panel in front, once the bar has drawn itself in. */
async function press(page: Page) {
  await still(page);
  // An open sheet would take the press for itself.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  return box;
}

type Seen = { left: number; top: number; right: number; bottom: number; frame: boolean };

/** Starts to note, at every frame, what is seen of the carrier: where all of its four clips
    are, while it is there to be seen. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const seen: Seen[] = ((window as unknown as { seen: Seen[] }).seen = []);
    const look = () => {
      const host = document.querySelector<HTMLElement>(".carrier");
      if (host && host.dataset.state && getComputedStyle(host).visibility === "visible" && Number(getComputedStyle(host).opacity) > 0.5) {
        const boxes = [...host.querySelectorAll(".carrier-box")].map((box) => box.getBoundingClientRect());
        // Of the window: grown, the shape's corners lie beyond it.
        seen.push({
          left: Math.max(0, ...boxes.map((box) => box.left)),
          top: Math.max(0, ...boxes.map((box) => box.top)),
          right: Math.min(innerWidth, ...boxes.map((box) => box.right)),
          bottom: Math.min(innerHeight, ...boxes.map((box) => box.bottom)),
          frame: !!host.querySelector("iframe"),
        });
      }
      requestAnimationFrame(look);
    };
    look();
  });

const sightings = (page: Page) => page.evaluate(() => (window as unknown as { seen: Seen[] }).seen);

/** The theme's page stands in the carrier, grown to the window. */
async function landed(page: Page) {
  await expect(page).toHaveURL(address, SLOW);
  await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
  await expect(page.frameLocator(".carrier iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
}

/** The gallery whole again, with nothing of the theme left. */
async function gallery(page: Page) {
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".carrier iframe")).toHaveCount(0, SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
}

const within = (outer: Seen, inner: Seen, give = 1) => outer.left <= inner.left + give && outer.top <= inner.top + give && outer.right >= inner.right - give && outer.bottom >= inner.bottom - give;

test.describe.configure({ timeout: 120_000 });

test("grows the living page out of its panel, in one piece, and holds on to it", async ({ page }) => {
  await openCanvas(page);
  await watch(page);
  const box = await press(page);
  await landed(page);
  const seen = await sightings(page);
  // It starts on the panel, lifted a little out of its place.
  const first = seen[0];
  expect(Math.abs(first.left - box.left)).toBeLessThan(16);
  expect(Math.abs(first.right - (box.left + box.width))).toBeLessThan(16);
  expect(first.right - first.left).toBeLessThan(box.width * 1.3);
  // It only ever grows, to the whole window.
  for (let i = 1; i < seen.length; i++) expect(within(seen[i], seen[i - 1]), `sighting ${i}: ${JSON.stringify(seen.slice(Math.max(0, i - 2), i + 1))}`).toBe(true);
  const { width, height } = page.viewportSize()!;
  expect(within(seen.at(-1)!, { left: 0, top: 0, right: width, bottom: height, frame: true })).toBe(true);
  // The one frame there ever is, and the theme's page makes none of its own.
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect(page.locator(".theme-page iframe")).toHaveCount(0);
  // Grown, nothing of the carrier's shape is left: the page is the window.
  const frame = await page.locator(".carrier iframe").boundingBox();
  expect(frame).toEqual({ x: 0, y: 0, width, height });
});

/** Every frame the screen is given from here on, with the time it was made, in ms. */
async function screencast(page: Page) {
  const client = await page.context().newCDPSession(page);
  const frames: { at: number; data: string }[] = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp! * 1000, data });
    void client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await client.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  return async () => {
    await client.send("Page.stopScreencast");
    return frames;
  };
}

/** How wide what is painted magenta in a picture is. */
async function magenta(data: string) {
  const { data: raw, info } = await sharp(Buffer.from(data, "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let [from, to] = [info.width, -1];
  for (let y = 0; y < info.height; y += 4)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      if (raw[i] > 200 && raw[i + 1] < 60 && raw[i + 2] > 200) [from, to] = [Math.min(from, x), Math.max(to, x)];
    }
  return Math.max(0, to - from);
}

test("grows on while the thread is held for half a second", async ({ page }) => {
  await openCanvas(page);
  // The carrier painted one colour of its own, and nothing over it, so that its edge is found.
  await page.addStyleTag({ content: ".carrier-body { background: #f0f !important } .carrier-page, .carrier-film { visibility: hidden }" });
  const frames = await screencast(page);
  // Held for as long as a phone takes to read a large script.
  await page.evaluate(() => {
    const held: number[] = ((window as unknown as { held: number[] }).held = []);
    const hold = () => {
      held.push(Date.now());
      const from = performance.now();
      while (performance.now() - from < 500);
      held.push(Date.now());
    };
    const look = () => {
      if (!document.querySelector(".carrier-tl")?.getAnimations().length) return requestAnimationFrame(look);
      // Set back to near its start, however long a frame is here, so that the edge has far to
      // go; drawn so once, and then held.
      for (const one of document.querySelector(".carrier")!.getAnimations({ subtree: true })) one.currentTime = 200;
      requestAnimationFrame(hold);
    };
    look();
  });
  await press(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { held: number[] }).held.length), SLOW).toBe(2);
  const [from, to] = await page.evaluate(() => (window as unknown as { held: number[] }).held);
  // Their times are their own: they are not always handed over in that order.
  const during = (await frames()).filter((frame) => frame.at > from + 40 && frame.at < to - 10).sort((a, b) => a.at - b.at);
  expect(during.length).toBeGreaterThan(3);
  const widths = await Promise.all(during.map((frame) => magenta(frame.data)));
  // On, and never back.
  expect(widths.at(-1)! - widths[0]).toBeGreaterThan(24);
  for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThanOrEqual(widths[i - 1] - 2);
});

test("goes back into its panel, to where the gallery was left", async ({ page }) => {
  await openCanvas(page);
  const box = await press(page);
  await landed(page);
  await watch(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  const seen = await sightings(page);
  for (let i = 1; i < seen.length; i++) expect(within(seen[i - 1], seen[i]), `sighting ${i}: ${JSON.stringify(seen.slice(Math.max(0, i - 2), i + 1))}`).toBe(true);
  const last = seen.at(-1)!;
  expect(Math.abs(last.left - box.left)).toBeLessThan(24);
  expect(Math.abs(last.right - (box.left + box.width))).toBeLessThan(24);
  const after = await frontBox(page);
  expect(Math.abs(after.left - box.left)).toBeLessThan(2);
  expect(Math.abs(after.width - box.width)).toBeLessThan(2);
});

// On a slow device the gallery, woken, is long over its first picture, and may halt again on the
// way. The carrier's flight runs on by itself all the while: it must not set out before that
// picture is drawn, and the panel's place, which the canvas leaves empty under the carrier, is
// where the carrier is, or has its panel.
test("leaves no place empty on the way back, though the gallery is slow to draw", async ({ page }) => {
  await openCanvas(page);
  await press(page);
  await landed(page);
  await page.evaluate((theme) => {
    type Slab = { slug: string; ghost: boolean; opacity: number; quad: { x: number; y: number }[] };
    const canvas = (window as unknown as { __rupaCanvas: { inspect(): { inside: number; slabs: Slab[] } } }).__rupaCanvas;
    const seen = ((window as unknown as { back: { first: number; empty: string[]; apart: number[] } }).back = { first: 0, empty: [] as string[], apart: [] as number[] });
    const hold = (ms: number) => {
      const until = performance.now() + ms;
      while (performance.now() < until);
    };
    new MutationObserver((_, watch) => {
      const host = document.querySelector<HTMLElement>('.carrier[data-state="flying"]');
      if (!host) return;
      watch.disconnect();
      // Longer than the whole flight, in the first frame the woken canvas draws.
      requestAnimationFrame(() => hold(2000));
      let [frames, held] = [0, false];
      const look = () => {
        if (!host.dataset.state) return;
        const { inside, slabs } = canvas.inspect();
        const slab = slabs.find((one) => one.slug === theme && !one.ghost);
        const shown = Number(getComputedStyle(host).opacity) > 0.5;
        const boxes = [...host.querySelectorAll(".carrier-box")].map((box) => box.getBoundingClientRect());
        const [left, top] = [Math.max(...boxes.map((box) => box.left)), Math.max(...boxes.map((box) => box.top))];
        const [right, bottom] = [Math.min(...boxes.map((box) => box.right)), Math.min(...boxes.map((box) => box.bottom))];
        // The panel is as the film over it: it covers the carrier's shape, edge to edge one way.
        const off = (key: "x" | "y", from: number, to: number) => {
          const all = slab!.quad.map((point) => point[key]);
          const [low, high] = [Math.min(...all), Math.max(...all)];
          return { middle: Math.abs((low + high) / 2 - (from + to) / 2), size: Math.abs(high - low - (to - from)) };
        };
        // The frame after the one that was held is the first to tell the time.
        if (++frames === 2) seen.first = (Math.min(right, innerWidth) - Math.max(left, 0)) / innerWidth;
        if (slab && slab.opacity === 0) {
          if (!shown) seen.empty.push(`frame ${frames}, inside ${inside.toFixed(2)}`);
          else if (held) {
            const [across, down] = [off("x", left, right), off("y", top, bottom)];
            seen.apart.push(Math.max(across.middle, down.middle, Math.min(across.size, down.size)));
          }
        }
        // And half a second once more, early on the way.
        if (!held && frames > 2 && inside < 0.95) {
          held = true;
          requestAnimationFrame(() => {
            hold(500);
            requestAnimationFrame(look);
          });
          return;
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }).observe(document.body, { subtree: true, attributes: true });
  }, THEME);
  await page.keyboard.press("Escape");
  await gallery(page);
  const back = await page.evaluate(() => (window as unknown as { back: { first: number; empty: string[]; apart: number[] } }).back);
  // Still about the window when the gallery had drawn itself, and not at its panel already.
  expect(back.first, "how much of the window the carrier has after the first picture").toBeGreaterThan(0.9);
  expect(back.empty).toEqual([]);
  expect(Math.max(0, ...back.apart), `the carrier and its place, apart by ${back.apart.map((one) => Math.round(one)).join(" ")}`).toBeLessThan(12);
});

test("turned back half way in, goes back from where it is, and leaves no theme's page behind", async ({ page }) => {
  await openCanvas(page);
  await watch(page);
  await press(page);
  // Half way: wider than the panel by a good part, and not yet the window.
  await page.waitForFunction(() => {
    const boxes = [...document.querySelectorAll(".carrier-box")].map((box) => box.getBoundingClientRect());
    return boxes.length === 4 && Math.min(...boxes.map((box) => box.right)) - Math.max(...boxes.map((box) => box.left)) > 340;
  });
  await page.keyboard.press("Escape");
  await gallery(page);
  const seen = await sightings(page);
  const widest = seen.reduce((most, one, i) => (one.right - one.left > seen[most].right - seen[most].left ? i : most), 0);
  // Out, then in, each way one way only.
  for (let i = 1; i <= widest; i++) expect(within(seen[i], seen[i - 1], 2), `on the way out, ${i}: ${JSON.stringify(seen.slice(i - 1, i + 1))}`).toBe(true);
  for (let i = widest + 1; i < seen.length; i++) expect(within(seen[i - 1], seen[i], 2), `on the way back, ${i}: ${JSON.stringify(seen.slice(i - 1, i + 1))} of ${seen.length}, widest ${widest}`).toBe(true);
  // And it is a theme's page to be entered again.
  await press(page);
  await landed(page);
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

test("goes back the same way by the browser's own button", async ({ page }) => {
  await openCanvas(page);
  await press(page);
  await landed(page);
  await watch(page);
  await page.evaluate(() => history.back());
  await gallery(page);
  const seen = await sightings(page);
  expect(seen.length).toBeGreaterThan(3);
  expect(seen.at(-1)!.right - seen.at(-1)!.left).toBeLessThan(seen[0].right - seen[0].left);
});

test("stands in the gallery at once where the browser drew a transition of its own", async ({ page }) => {
  // As for a swipe on an iPhone.
  await page.addInitScript(() => Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get: () => true }));
  await openCanvas(page);
  await press(page);
  await landed(page);
  await watch(page);
  await page.evaluate(() => history.back());
  await gallery(page);
  // Nothing flew: the page was the window's for as long as it was seen at all.
  const { width, height } = page.viewportSize()!;
  for (const one of await sightings(page)) expect(within(one, { left: 0, top: 0, right: width, bottom: height, frame: true })).toBe(true);
  await press(page);
  await landed(page);
});

test("turns the room to the ground of the look last chosen, and tells the frame that it is come to", async ({ page }) => {
  const ground = "oklch(0.96 0.01 20)";
  await openCanvas(page, { storage: { "rupa.seen": "1", [`rupa.look.${THEME}`]: "palette=rose", [`rupa.ground.${THEME}`]: ground } });
  await press(page);
  await expect.poll(() => page.evaluate(() => document.querySelector<HTMLElement>(".carrier")?.style.getPropertyValue("--carrier-ground")), SLOW).toBe(ground);
  await expect(page.locator(".carrier iframe")).toHaveAttribute("src", `/frame/${THEME}?palette=rose&settled`, SLOW);
  await landed(page);
});

test("opens a theme's address on the theme's ground, the frame unseen until its words", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(`**/frame/${THEME}*`, async (route) => {
    await held;
    await route.continue();
  });
  await page.addInitScript((theme) => localStorage.setItem(`rupa.look.${theme}`, "palette=rose"), THEME);
  await page.goto(`/themes/${THEME}`, { waitUntil: "domcontentloaded" });
  const stage = page.locator(".theme-page .stage");
  const ground = () => stage.evaluate((element) => [getComputedStyle(element).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue("--kept-ground")]);
  await expect(page.locator(".carrier iframe")).toHaveCount(1, SLOW);
  await expect(page.locator(".carrier iframe")).toHaveCSS("opacity", "0");
  // Opened by its address, the theme is not told that it is come to: it opens as it does anywhere.
  await expect(page.locator(".carrier iframe")).toHaveAttribute("src", `/frame/${THEME}?palette=rose`);
  await expect(page.locator("video")).toHaveCount(0);
  const [painted] = await ground();
  expect(painted).not.toBe("rgba(0, 0, 0, 0)");
  release();
  await expect(page.locator(".carrier iframe")).toHaveCSS("opacity", "1", { timeout: 60_000 });
});

test("turned again on the way back, goes in after all, to the same page", async ({ page }) => {
  await openCanvas(page);
  await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await page.waitForFunction(() => location.pathname === "/" && document.querySelector<HTMLElement>(".carrier")?.dataset.state === "flying");
  const frame = await page.locator(".carrier iframe").elementHandle();
  await page.evaluate(() => history.forward());
  await landed(page);
  // The frame it was never gave way to another.
  expect(await frame!.evaluate((element) => element.isConnected)).toBe(true);
});

test("takes one panel at a time: a press on another while it grows is not taken", async ({ page }) => {
  await openCanvas(page);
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

/** Notes every state the carrier takes, from here on. */
const states = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = ((window as unknown as { states: string[] }).states = []);
    new MutationObserver(() => seen.push(document.querySelector<HTMLElement>(".carrier")?.dataset.state ?? "")).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
  });

test("fades the whole page in and out, with nothing flying, where less motion is asked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openCanvas(page);
  await states(page);
  await press(page);
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  const seen = await page.evaluate(() => (window as unknown as { states: string[] }).states);
  expect(seen).toContain("full");
  expect(seen).not.toContain("flying");
});

test("grows the theme out of the grid's panel on a device that saves data, and fetches no video", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const videos: string[] = [];
  page.on("request", (request) => /\.mp4$/.test(request.url()) && videos.push(request.url()));
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await page.locator(`a[data-slug="${THEME}"]`).click();
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  expect(videos).toEqual([]);
});

// The sentence is part of the flat page, so it goes and comes with the panels: in the picture of
// the page on the way in, and in the page itself on the way back.
test("keeps the sentence over the grid on the way back, as on the way in", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await page.locator(`a[data-slug="${THEME}"]`).click();
  await landed(page);
  // How much of the sentence is there, at every frame of the way back.
  await page.evaluate(() => {
    const seen: string[] = ((window as unknown as { sentence: string[] }).sentence = []);
    const look = () => {
      const sentence = document.querySelector(".gallery[data-flying] .opening");
      if (sentence && document.querySelector(".carrier[data-state]")) seen.push(getComputedStyle(sentence).opacity);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  const seen = await page.evaluate(() => (window as unknown as { sentence: string[] }).sentence);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.filter((one) => one !== "1")).toEqual([]);
});

test("shows a theme whose frame never answers, after its patience, and goes back from it", async ({ page }) => {
  await openCanvas(page);
  await page.route(`**/frame/${THEME}*`, () => {});
  await press(page);
  await expect(page).toHaveURL(address, SLOW);
  // The dock does not wait for the frame, and the panel's picture stands meanwhile.
  await expect(page.getByRole("link", { name: "Back to the gallery" })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".carrier[data-up]")).toHaveCount(0);
  await expect(page.locator(".carrier-picture > *").first()).toBeVisible();
  await expect(page.locator(".carrier[data-up]")).toBeAttached({ timeout: 40_000 });
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

// What the owner reads from a device of their own, on a staging address only.
test("writes how long the way in took on a theme's page, where a staging address asks", async ({ page }) => {
  await openCanvas(page, { address: "http://staging-rupa.localhost:3100/?trace" });
  await press(page);
  await landed(page);
  await expect(page.locator("#rupa-trace")).toContainText(/in: words \d+ ms, whole \d+ ms, grown \d+ ms/, SLOW);
  await expect(page.locator("#rupa-trace")).toContainText(/in: \d+ late frames while growing, longest \d+ ms/);
});

test("loads the frame of the theme in front before it is pressed, on a staging address that asks", async ({ page }) => {
  await openCanvas(page, { address: "http://staging-rupa.localhost:3100/?ahead" });
  const held = page.locator('.carrier[data-state="ahead"] iframe');
  await expect(held).toHaveAttribute("src", `/frame/${THEME}?settled`, SLOW);
  const inside = page.frameLocator(".carrier iframe").locator("html");
  await expect(inside).toHaveAttribute("data-ready", /.*/, { timeout: 60_000 });
  // Whole, it rests, unseen: nothing of it takes from the gallery.
  await expect(inside).toHaveAttribute("data-paused", /.*/, SLOW);
  await expect(page.locator(".carrier")).toHaveCSS("z-index", "-1");
  await expect(page.locator(".carrier")).toHaveAttribute("inert", "");
  // Another theme comes to the front: the frame is thrown away, and that one's is loaded.
  await page.keyboard.press("ArrowRight");
  await expect(held).not.toHaveAttribute("src", `/frame/${THEME}?settled`, SLOW);
  await expect.poll(() => held.getAttribute("src"), SLOW).toContain("/frame/");
  // Pressed, it is the frame that grows.
  const frame = await held.elementHandle();
  const { front } = await report(page);
  await press(page);
  await expect(page).toHaveURL(new RegExp(`/themes/${front}$`), SLOW);
  await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
  expect(await frame!.evaluate((element) => element.isConnected)).toBe(true);
});

/** The pixels of a picture of the window, every sixth of them, that lie on no panel. */
async function beside(page: Page) {
  const shot = await page.screenshot();
  const { slabs } = await report(page);
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const on = (x: number, y: number) =>
    slabs.some(({ quad }) => {
      // Within a panel, or within 3 px of one.
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      return x > Math.min(...xs) - 3 && x < Math.max(...xs) + 3 && y > Math.min(...ys) - 3 && y < Math.max(...ys) + 3;
    });
  const found: number[][] = [];
  for (let y = 0; y < info.height; y += 6)
    for (let x = 0; x < info.width; x += 6) if (!on(x, y)) found.push([...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)]);
  return found;
}

/** Until no panel moves any more. The canvas counts as still while panels are on their way to
    where a filter gathers them. */
async function stood(page: Page) {
  let last = "";
  await expect
    .poll(async () => {
      const now = JSON.stringify((await report(page)).slabs.map((slab) => slab.quad.map((point) => [Math.round(point.x), Math.round(point.y)])));
      const same = now === last;
      last = now;
      return same;
    }, { ...SLOW, intervals: [300] })
    .toBe(true);
}

// The gallery goes along (the owner's words): from whatever place a panel is pressed, what is
// beside it on the way is the ground of the theme that is entered, never the gallery's own. The
// canvas is held at each tenth of the way by a clock of the test's own, in a window small
// enough that software draws it soon, its previews at rest.
test.describe("the room goes along", () => {
  test.use({ viewport: { width: 320, height: 500 } });
  // One engine draws one canvas: the three projects would differ in nothing.
  test.skip(({ isMobile }) => !isMobile, "once is enough");

  for (const mode of ["dark", "light"] as const)
    for (const gathered of [false, true]) {
      test(`leaves no part of the window in the gallery's own ground, ${mode}, ${gathered ? "among gathered panels" : "from a panel at each edge and corner"}`, async ({ page }) => {
        test.setTimeout(300_000);
        await page.emulateMedia({ colorScheme: mode });
        await openCanvas(page);
        await still(page);
        // What stands over the canvas is not the room's.
        await page.addStyleTag({ content: ".gallery { visibility: hidden !important }" });
        await page.evaluate(() => window.__rupaCanvas!.setPaused(true));
        const slug = (await report(page)).front!;
        if (gathered) {
          await page.evaluate((all) => window.__rupaCanvas!.setMatches(all), [slug, "sample-comic"]);
          await stood(page);
        }
        const home = (await report(page)).place;
        const places = gathered ? [[0, 0], [0, 0.3]] : [[0, 0], [-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]];
        for (const [across, down] of places) {
          await page.evaluate(
            ({ slug, place }) => {
              const canvas = window.__rupaCanvas!;
              canvas.rest();
              canvas.setPlace(place);
              const held = { at: 0, lift: 160, grow: 1300, curve: (t: number) => t, towards: 1 as const, held: false, go() {}, turn() {}, end: () => 0, state: () => ({ at: held.at, lift: 0, p: 0 }) };
              (window as unknown as { held: typeof held }).held = held;
              canvas.setInto("#ff00ff");
              void canvas.enter(slug, held);
            },
            { slug, place: { column: home.column + across, row: home.row + down } },
          );
          for (let tenth = 1; tenth <= 9; tenth++) {
            const at = 146 * tenth;
            await page.evaluate((at) => ((window as unknown as { held: { at: number } }).held.at = at), at);
            await expect.poll(async () => (await report(page)).inside, SLOW).toBeCloseTo(Math.max(0, at - 160) / 1300, 3);
            await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
            const pixels = await beside(page);
            // The ground turned to, with a shadow on it or not; the gallery's own ground, dark
            // or light, is nowhere near it.
            const stray = pixels.filter(([r, g, b]) => !(r > 190 && g < 60 && b > 190));
            expect(stray.length, `${across},${down} at ${tenth} tenths, of ${pixels.length}: ${JSON.stringify(stray.slice(0, 3))}`).toBe(0);
          }
        }
      });
    }
});

// A slow device draws so seldom that the theme's page can come before the frame has been asked
// for: the page is carried all the same, and makes no stage and no frame of its own.
test("carries the page even where the route comes before the frame is asked for", async ({ page }) => {
  await openCanvas(page);
  await still(page);
  // Every picture the shell waits for comes late, as on a busy device.
  await page.evaluate(() => {
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => window.setTimeout(() => real(run), 400);
  });
  await watch(page);
  await press(page);
  await expect(page).toHaveURL(address, SLOW);
  await expect(page.locator(".theme-page")).toBeAttached(SLOW);
  await expect(page.locator(".theme-page .stage")).toHaveCount(0);
  await expect(page.locator(".carrier iframe")).toHaveAttribute("src", /[?&]settled\b/, SLOW);
  await landed(page);
  await expect(page.locator(".carrier iframe")).toHaveCount(1);
});

// Early on the way, its picture gives way to the living page (DESIGN.md, Into the theme), and
// by a melt where the page was there before the press: the two are not composed alike.
test("gives way from the preview to a page loaded ahead by a melt, early on the way", async ({ page }) => {
  await openCanvas(page, { address: "http://staging-rupa.localhost:3100/?ahead" });
  await expect(page.frameLocator('.carrier[data-state="ahead"] iframe').locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>(".carrier")!;
    const seen: string[] = ((window as unknown as { films: string[] }).films = []);
    new MutationObserver(() => seen.push(host.dataset.film ?? "whole")).observe(host, { attributes: true, attributeFilter: ["data-film"] });
  });
  await press(page);
  await landed(page);
  // Whole as the carrier takes the panel's place, and then gone over its 240 ms.
  expect(await page.evaluate(() => (window as unknown as { films: string[] }).films)).toEqual(["whole", "gone"]);
});

// The page shows already on the way in where it came early, as one loaded ahead does. Turned
// back, it gives way to the panel's preview in the last of the way, as from the theme's page.
test("turned back from a page that shows, hands its place to the preview before it is gone", async ({ page }) => {
  await openCanvas(page, { address: "http://staging-rupa.localhost:3100/?ahead" });
  await expect(page.frameLocator('.carrier[data-state="ahead"] iframe').locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  // At every frame: how much of the preview is seen over the page.
  await page.evaluate(() => {
    const seen: number[] = ((window as unknown as { film: number[] }).film = []);
    const look = () => {
      const host = document.querySelector<HTMLElement>(".carrier");
      if (host?.dataset.state === "flying") {
        const picture = getComputedStyle(host.querySelector(".carrier-picture")!);
        seen.push(picture.visibility === "hidden" ? 0 : Number(picture.opacity) * Number(getComputedStyle(host.querySelector(".carrier-film")!).opacity));
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await press(page);
  await page.waitForFunction(() => {
    const boxes = [...document.querySelectorAll(".carrier-box")].map((box) => box.getBoundingClientRect());
    return boxes.length === 4 && Math.min(...boxes.map((box) => box.right)) - Math.max(...boxes.map((box) => box.left)) > 340;
  });
  await page.keyboard.press("Escape");
  await expect(page.locator(".carrier")).not.toHaveAttribute("data-state", "flying", SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  const film = await page.evaluate(() => (window as unknown as { film: number[] }).film);
  // Gone while the page shows, and whole again at the end.
  expect(Math.min(...film)).toBe(0);
  expect(film.at(-1)).toBeGreaterThan(0.9);
});

// The picture of the grid that flies with its panel is styled as the gallery it was made from,
// whose own styles must not set it back into the flow of the page that comes.
test("keeps the grid about the panel while the theme's page comes under it", async ({ page }) => {
  await page.goto("/?q=northlight");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
  // At every frame of the flight: where the picture of the page stands, and how.
  await page.evaluate(() => {
    const seen: string[] = ((window as unknown as { around: string[] }).around = []);
    const look = () => {
      const copy = document.querySelector<HTMLElement>(".around");
      if (copy) {
        const { left, top, right, bottom } = copy.getBoundingClientRect();
        const covers = left <= 1 && top <= 1 && right >= innerWidth - 1 && bottom >= innerHeight - 1;
        seen.push(`${getComputedStyle(copy).position} ${covers}${document.querySelector(".theme-page") ? " with the page" : ""}`);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.locator(`a[data-slug="${THEME}"]`).click();
  await expect(page).toHaveURL(address, SLOW);
  await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
  const seen = await page.evaluate(() => (window as unknown as { around: string[] }).around);
  expect(seen).toContain("fixed true with the page");
  expect(seen.filter((one) => !one.startsWith("fixed true"))).toEqual([]);
});

// The way back into the grid's last panel, which stands below the window at the top of the page:
// come to from there, and come to by the theme's address. All of the shape is in the window at
// every frame, down to the panel.
for (const byAddress of [false, true]) {
  test(`goes back into a panel far down the grid, the theme ${byAddress ? "opened by its address" : "pressed there"}`, async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
    await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
    const link = page.locator(".gallery:not(.around) .themes a[data-slug]").last();
    const panel = link.locator(".picture-box");
    let left: number | null = null;
    if (byAddress) await page.goto((await link.getAttribute("href"))!);
    else {
      await panel.evaluate((box) => box.scrollIntoView({ block: "center", behavior: "instant" }));
      left = (await panel.boundingBox())!.y;
      await link.click();
    }
    await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
    await expect(page.frameLocator(".carrier iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
    await watch(page);
    await page.getByRole("link", { name: "Back to the gallery" }).click();
    await expect(page).toHaveURL(/\/$/, SLOW);
    await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
    await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
    const at = (await panel.boundingBox())!;
    const seen = await sightings(page);
    for (const one of seen) expect(one.bottom - one.top, JSON.stringify(one)).toBeGreaterThan(at.height - 2);
    expect(Math.abs(seen.at(-1)!.top - at.y)).toBeLessThan(24);
    // Where it was left, to the pixel.
    if (left !== null) expect(Math.abs(at.y - left)).toBeLessThan(2);
  });
}

// The panel keeps its own shape while the carrier passes from the window's to it: seen under the
// carrier, its picture stands out above and below as a second page.
test("shows no second picture of the theme about the carrier in the grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await expect(page.locator(".themes")).toHaveCSS("opacity", "1");
  const link = page.locator(`.themes a[data-slug="${THEME}"]`);
  // At every frame on which the carrier is seen on its way: how much of the panel's picture is.
  await page.evaluate((slug) => {
    const seen: string[] = ((window as unknown as { under: string[] }).under = []);
    const look = () => {
      const host = document.querySelector('.carrier[data-state="flying"]');
      const flying = document.querySelector(".around") ?? document.querySelector(".gallery");
      const picture = flying?.querySelector(`a[data-slug="${slug}"] .picture-box`);
      if (host && picture && getComputedStyle(host).opacity === "1") seen.push(getComputedStyle(picture).opacity);
      requestAnimationFrame(look);
    };
    look();
  }, THEME);
  const taken = () => page.evaluate(() => (window as unknown as { under: string[] }).under.splice(0));
  await link.click();
  await landed(page);
  const into = await taken();
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page.locator(".theme-page")).toHaveCount(0, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  const out = await taken();
  for (const seen of [into, out]) {
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((opacity) => opacity !== "0")).toEqual([]);
  }
  await expect(link.locator(".picture-box")).toHaveCSS("opacity", "1");
});

// A keyboard reaches the panels while the canvas is still being built, and a slow device shows
// them: the canvas that comes then has no way back to make, and leaves the way in alone.
test("goes on into a theme pressed before the canvas was built", async ({ page }) => {
  // The theme's page is held back until the canvas stands, as a slow line would.
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(`**/themes/${THEME}*`, async (route) => {
    await held;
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
  await expect(page.locator(".gallery:not(.around)")).toHaveAttribute("data-view", "canvas", SLOW);
  release();
  await landed(page);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await gallery(page);
});
