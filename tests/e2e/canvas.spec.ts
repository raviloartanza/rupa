// The endless canvas, on the gallery, at the three sizes. These browsers draw WebGL in
// software, where the canvas does not start by itself: each test says there is a graphics
// card. Frames are slow here, so nothing is judged by a clock; the judge of the frame
// rate is off except where it is what is tested.

import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { front, frontBox, LAST, openBar, openCanvas, report, SENTENCE, SLOW, still } from "./gallery-page";

// Every test draws a room in software.
test.describe.configure({ timeout: 150_000 });

/** What is the same at every size runs at one: each of these tests is slow to draw. */
const once = (page: Page) => test.skip(page.viewportSize()!.width < 1024, "the same at every size");

/** The gallery with its canvas at rest and the navbar drawn in, out of the way of a hand. */
async function open(page: Page, options: Parameters<typeof openCanvas>[1] = {}) {
  const errors = await openCanvas(page, options);
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  return errors;
}

/** A hand on the canvas, moved by so much and lifted after resting, so nothing is thrown. */
async function pull(page: Page, dx: number, dy: number) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 + dx / 2, height / 2 + dy / 2, { steps: 4 });
  await page.mouse.move(width / 2 + dx, height / 2 + dy, { steps: 4 });
  await page.waitForTimeout(200);
  await page.mouse.up();
}

/** One panel's size at the three widths (DESIGN.md, Layout: Gallery canvas). */
const PANEL: Record<number, [number, number]> = { 1440: [720, 450], 820: [574, 359], 390: [254, 452] };

/** A size as it should be, or a little larger: a slab that answers stands nearer. */
function expectSize(measured: number, size: number) {
  expect(measured).toBeGreaterThan(size - 1.5);
  expect(measured).toBeLessThan(size * 1.03);
}

/** How far a box stands from the middle of the window, across. A living canvas drifts. */
const offMiddle = (page: Page, box: { left: number; width: number }) =>
  Math.abs(box.left + box.width / 2 - page.viewportSize()!.width / 2);

test("opens on the first theme, at its size, with its name under it", async ({ page }) => {
  const errors = await open(page);
  await front(page).toBe("sample-aurora");
  const [width, height] = PANEL[page.viewportSize()!.width];
  const box = await frontBox(page);
  expectSize(box.width, width);
  expectSize(box.height, height);
  expect(offMiddle(page, box)).toBeLessThan(2);
  const label = page.locator('.room [data-slug="sample-aurora"][data-shown]');
  await expect(label).toContainText("Northlight");
  await expect(label).toContainText("Work tools · Finance");
  const { slabs } = await report(page);
  expect(slabs.length).toBeGreaterThan(4);
  expect(errors).toEqual([]);
});

test("takes a hand on the room, not on the page that stands over it", async ({ page }) => {
  await open(page);
  // The middle of the window and a lower corner.
  const hit = await page.evaluate(() =>
    [
      [innerWidth / 2, innerHeight / 2],
      [8, innerHeight - 8],
    ].map(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".room")),
  );
  expect(hit).toEqual([true, true]);
});

test("is hidden from assistive technology, which has the list", async ({ page }) => {
  once(page);
  await open(page);
  await expect(page.locator(".room canvas").locator("..")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByRole("list", { name: "Themes" }).getByRole("link").first()).toBeAttached();
});

test("plays the previews in view, and pause stops them all", async ({ page }) => {
  await open(page);
  const playing = () => report(page).then((r) => r.playing.length);
  await expect.poll(playing, SLOW).toBeGreaterThanOrEqual(1);
  // A phone holds one video, a laptop several.
  if (page.viewportSize()!.width < 768) expect(await playing()).toBe(1);
  else await expect.poll(playing, SLOW).toBeGreaterThan(1);
  await openBar(page);
  await page.getByRole("button", { name: "Pause previews" }).click();
  await expect.poll(playing, SLOW).toBe(0);
  await openBar(page);
  await page.getByRole("button", { name: "Play previews" }).click();
  await expect.poll(playing, SLOW).toBeGreaterThanOrEqual(1);
});

test("follows a drag in any direction and goes on for ever", async ({ page }) => {
  await open(page);
  const start = await report(page);
  await pull(page, -260, -180);
  await still(page);
  const after = await report(page);
  // A laptop's canvas rests where it is left; a touch screen's settles on a panel. Either
  // way it has gone further than a canvas left alone drifts.
  expect(Math.hypot(after.place.column - start.place.column, after.place.row - start.place.row)).toBeGreaterThan(0.1);
  if (page.viewportSize()!.width >= 1024) {
    expect(after.place.column).toBeGreaterThan(start.place.column);
    expect(after.place.row).toBeGreaterThan(start.place.row);
  }
  // Far off in the other direction there is as much to see, and it moves on from there.
  await page.evaluate(() => {
    window.__rupaCanvas!.setPlace({ column: -4000, row: 2500 });
    window.__rupaCanvas!.glide(-700, 500);
  });
  await still(page);
  const far = await report(page);
  expect(far.place.column).toBeLessThan(-4000);
  expect(far.front).not.toBeNull();
  expect(far.slabs.length).toBeGreaterThan(4);
});

test("comes to rest with one panel in the middle on a touch screen", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "a laptop's canvas rests where it is left");
  await open(page);
  await pull(page, -page.viewportSize()!.width * 0.35, 0);
  await still(page);
  await front(page).toBe("sample-paper");
  // At rest in the middle it answers, as a panel pointed at does elsewhere: it comes nearer.
  const [width] = PANEL[page.viewportSize()!.width];
  await expect.poll(async () => (await frontBox(page)).width, SLOW).toBeGreaterThan(width + 1);
  expect(offMiddle(page, await frontBox(page))).toBeLessThan(3);
});

test("moves by one panel with the arrow keys", async ({ page }) => {
  once(page);
  await open(page);
  await page.keyboard.press("ArrowRight");
  await front(page).toBe("sample-paper");
  await still(page);
  await page.keyboard.press("ArrowLeft");
  await front(page).toBe("sample-aurora");
  await page.keyboard.press("ArrowLeft");
  await front(page).toBe(LAST);
});

test("moves with a wheel", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1024, "a wheel is a laptop's");
  await open(page);
  const { place } = await report(page);
  await page.mouse.move(720, 450);
  // Half a panel and half its gap, which is 6% of the panel.
  await page.mouse.wheel(Math.round((PANEL[1440][0] * 1.06) / 2), 0);
  await expect.poll(async () => (await report(page)).place.column, SLOW).toBeCloseTo(place.column + 0.5, 1);
});

test("flies to a theme, and picks one by chance", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => window.__rupaCanvas!.flyTo("sample-comic"))).toBe(true);
  await front(page).toBe("sample-comic");
  expect(offMiddle(page, await frontBox(page))).toBeLessThan(4);
  await openBar(page);
  await page.getByRole("button", { name: "Pick for me" }).click();
  await front(page).not.toBe("sample-comic");
  await still(page);
});

test("gathers what matches, sends the rest into the dark, and comes back to the place left", async ({ page }) => {
  // The most steps of any test here, each waiting on frames drawn in software: a passing run
  // of CI has taken from one to over two minutes on it.
  test.setTimeout(300_000);
  await open(page);
  // Away from where the canvas opens, so that coming back is seen. Set, not dragged: the drag
  // has a test of its own, and costs a quarter of this one's time.
  await page.evaluate(() => window.__rupaCanvas!.setPlace({ column: 1, row: 1 }));
  await still(page);
  const left = (await report(page)).place;
  await openBar(page);
  await page.getByRole("button", { name: "Kind" }).click();
  await page.getByRole("button", { name: /^Finance\s*2$/ }).click();
  // The menu goes back into its button, and what stood under it is pressed.
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await report(page)).matches, SLOW).toEqual(["sample-aurora", "sample-toy"]);
  await still(page);
  await expect
    .poll(async () => {
      const { slabs } = await report(page);
      return slabs.filter((slab) => !slab.ghost).map((slab) => slab.slug).sort();
    }, SLOW)
    .toEqual(["sample-aurora", "sample-toy"]);
  // The rest have gone dark.
  await expect.poll(async () => (await report(page)).slabs.every((slab) => !slab.ghost || slab.light < 0.2), SLOW).toBe(true);
  // "Pick for me" stays among the matches.
  expect(["sample-aurora", "sample-toy"]).toContain(await page.evaluate(() => window.__rupaCanvas!.pick()));
  await openBar(page);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect.poll(async () => (await report(page)).matches, SLOW).toBeNull();
  await still(page);
  // To one place in twenty: left alone this long, the canvas has begun to drift on.
  await expect.poll(async () => (await report(page)).place.column, SLOW).toBeCloseTo(left.column, 1);
  expect((await report(page)).place.row).toBeCloseTo(left.row, 1);
  expect((await report(page)).slabs.every((slab) => !slab.ghost)).toBe(true);
});

test("starts at the first of too many matches, whole and below the bar", async ({ page }) => {
  await open(page);
  const slugs = await page.locator(".themes a[data-slug]").evaluateAll((links) => links.map((link) => (link as HTMLElement).dataset.slug!));
  await page.evaluate((all) => window.__rupaCanvas!.setMatches(all), slugs);
  await still(page);
  /** Where the first match's panel begins and ends, down the window. */
  const first = async () => {
    const panel = (await report(page)).slabs.find((slab) => !slab.ghost && slab.slug === slugs[0])!;
    return { top: Math.min(...panel.quad.map(({ y }) => y)), bottom: Math.max(...panel.quad.map(({ y }) => y)) };
  };
  await expect.poll(async () => (await first()).top, SLOW).toBeGreaterThan(60);
  await expect.poll(async () => (await first()).bottom, SLOW).toBeLessThan(page.viewportSize()!.height * 0.86);
});

test("goes dark when nothing matches, and says so", async ({ page }) => {
  once(page);
  await open(page, { address: "/?q=nothing-is-called-this" });
  await front(page).toBeNull();
  await expect.poll(async () => (await report(page)).slabs.every((slab) => slab.ghost && slab.light < 0.2), SLOW).toBe(true);
  expect(await page.evaluate(() => window.__rupaCanvas!.pick())).toBeNull();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await front(page).toBe("sample-aurora");
});

test("goes into a theme from its panel, and back to where it was", async ({ page }) => {
  await open(page);
  const before = await frontBox(page);
  await page.mouse.click(before.left + before.width / 2, before.top + before.height / 2);
  await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
  await page.goBack();
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await expect.poll(async () => Math.abs((await frontBox(page)).width - before.width), SLOW).toBeLessThan(before.width * 0.03);
  expect(Math.abs((await frontBox(page)).left - before.left)).toBeLessThan(before.width * 0.03);
});

test("comes nearer to a panel, which comes to the middle of the window, and goes back", async ({ page }) => {
  once(page);
  await open(page);
  const { width, height } = page.viewportSize()!;
  const before = await frontBox(page);
  expect(await page.evaluate(() => window.__rupaCanvas!.enter("sample-aurora"))).toBe(true);
  expect((await report(page)).inside).toBe(1);
  const near = await frontBox(page);
  expect(near.width / before.width).toBeGreaterThan(1.5);
  expect(Math.abs(near.left + near.width / 2 - width / 2)).toBeLessThan(width * 0.02);
  expect(Math.abs(near.top + near.height / 2 - height / 2)).toBeLessThan(height * 0.15);
  expect(await page.evaluate(() => window.__rupaCanvas!.back())).toBe(true);
  expect((await report(page)).inside).toBe(0);
  expect(Math.abs((await frontBox(page)).width - before.width)).toBeLessThan(before.width * 0.01);
});

// A phone's graphics card lowers its clock when every second frame is idle, and is then late
// for nearly every new picture of a video: until the drift begins, every frame is drawn.
test("draws every frame while a phone waits for the drift", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 600, "a laptop draws when it has something new, and a tablet as a phone");
  // A small window, which software draws fast enough for the room to have come to rest.
  await page.setViewportSize({ width: 240, height: 520 });
  // The videos play and tell of no picture: what is drawn meanwhile is drawn for the wait.
  await page.addInitScript(() => (HTMLVideoElement.prototype.requestVideoFrameCallback = () => 0));
  await open(page);
  await expect.poll(async () => (await report(page)).playing.length, SLOW).toBeGreaterThan(0);
  // A touch of the wheel starts the wait for the drift again, and the room settles well within it.
  await page.mouse.move(60, 260);
  await page.mouse.wheel(0, 2);
  await page.waitForTimeout(3500);
  const [ticks, drawn] = await page.evaluate(
    () =>
      new Promise<[number, number]>((done) => {
        const from = window.__rupaCanvas!.inspect().frames;
        const started = performance.now();
        let ticks = 0;
        const look = () => {
          ticks++;
          if (performance.now() - started < 1500) requestAnimationFrame(look);
          else done([ticks, window.__rupaCanvas!.inspect().frames - from]);
        };
        requestAnimationFrame(look);
      }),
  );
  expect(drawn / ticks).toBeGreaterThan(0.85);
});

test("sleeps in the dark where it is, and wakes to go back from there", async ({ page }) => {
  once(page);
  await open(page);
  await page.evaluate(() => {
    void window.__rupaCanvas!.enter("sample-aurora");
    window.__rupaCanvas!.sleep();
  });
  const slept = await report(page);
  expect(slept).toMatchObject({ asleep: true, playing: [] });
  await page.waitForTimeout(400);
  expect((await report(page)).frames).toBe(slept.frames);
  await page.evaluate(() => window.__rupaCanvas!.wake());
  expect(await page.evaluate(() => window.__rupaCanvas!.back())).toBe(true);
  expect(await report(page)).toMatchObject({ asleep: false, inside: 0, front: "sample-aurora" });
});

// On a slow device a theme pressed before the canvas was built is dark before it has drawn:
// put to sleep then, it still draws its first picture, which the gallery waits for.
test("draws its first picture though it is put to sleep before it", async ({ page }) => {
  once(page);
  await page.addInitScript(() => {
    let handle: typeof window.__rupaCanvas;
    Object.defineProperty(window, "__rupaCanvas", {
      configurable: true,
      get: () => handle,
      set(made: typeof window.__rupaCanvas) {
        handle = made;
        made?.sleep();
      },
    });
  });
  // The gallery is shown only once the canvas has drawn it.
  await openCanvas(page);
});

test("turns back on its way, and enters one panel at a time", async ({ page }) => {
  once(page);
  await open(page);
  // Without the first promise settling, this never returns.
  const [went, came] = await page.evaluate(async () => {
    const going = window.__rupaCanvas!.enter("sample-aurora");
    const coming = window.__rupaCanvas!.back();
    return [await going, await coming];
  });
  expect([went, came]).toEqual([false, true]);
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  expect(await page.evaluate(() => window.__rupaCanvas!.enter("sample-comic"))).toBe(true);
  expect(await page.evaluate(() => window.__rupaCanvas!.enter("sample-paper"))).toBe(false);
  expect((await report(page)).front).toBe("sample-comic");
});

test("draws a preview as a page shows it", async ({ page }) => {
  once(page);
  await open(page);
  expect(await page.evaluate(() => window.__rupaCanvas!.flyTo("sample-toy"))).toBe(true);
  await expect.poll(async () => (await report(page)).playing, SLOW).toContain("sample-toy");
  await openBar(page);
  await page.getByRole("button", { name: "Pause previews" }).click();
  await still(page);
  await page.waitForTimeout(800);
  const box = await frontBox(page);
  // Points of its plain ground, as parts of the panel.
  const points = [
    [0.5, 0.06],
    [0.97, 0.5],
    [0.03, 0.6],
  ];
  const expected = await page.evaluate((points) => {
    const video = [...document.querySelectorAll<HTMLVideoElement>(".room video")].find((one) => one.src.includes("/sample-toy-"))!;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d")!;
    context.drawImage(video, 0, 0);
    return points.map(([x, y]) => [...context.getImageData(x * video.videoWidth, y * video.videoHeight, 1, 1).data].slice(0, 3));
  }, points);
  const shot = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const dpr = shot.info.width / page.viewportSize()!.width;
  points.forEach(([x, y], i) => {
    const offset = (Math.floor((box.top + y * box.height) * dpr) * shot.info.width + Math.floor((box.left + x * box.width) * dpr)) * 3;
    const drawn = [...shot.data.subarray(offset, offset + 3)];
    drawn.forEach((value, channel) => expect(Math.abs(value - expected[i][channel]), `point ${i}`).toBeLessThanOrEqual(8));
  });
});

test("turns the lights of the room up and down with the mode", async ({ page }) => {
  once(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page);
  // A spot of the room between the panels, clear of their shadows.
  const spot = async () => {
    const { width, height } = page.viewportSize()!;
    const boxes = (await report(page)).slabs.map(({ quad }) => {
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      return { left: Math.min(...xs) - 12, right: Math.max(...xs) + 12, top: Math.min(...ys) - 12, bottom: Math.max(...ys) + 12 };
    });
    const clear = (x: number, y: number) => boxes.every((box) => x < box.left || x > box.right || y < box.top || y > box.bottom);
    for (let y = height - 6; y > 100; y -= 6) {
      for (let x = 4; x < width; x += 6) {
        if (!clear(x, y)) continue;
        const buffer = await page.screenshot({ clip: { x, y, width: 2, height: 2 } });
        return (await sharp(buffer).removeAlpha().raw().toBuffer())[0];
      }
    }
    throw new Error("the panels leave no room between them");
  };
  expect(await spot()).toBeLessThan(60);
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(spot, SLOW).toBeGreaterThan(180);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(spot, SLOW).toBeLessThan(60);
});

test("lights the panels around the sentence on a first visit, and the rest once it is moved", async ({ page }) => {
  await open(page, { storage: {} });
  const sentence = page.getByRole("heading", { name: SENTENCE });
  await expect(sentence).toHaveCSS("opacity", "1");
  const lightOfFront = () => report(page).then((r) => Math.max(...r.slabs.filter((slab) => slab.slug === "sample-aurora").map((slab) => slab.light)));
  await page.waitForTimeout(2000);
  // The panel directly behind the sentence is held darkest, so its words do not cross it.
  expect(await lightOfFront()).toBeGreaterThan(0.05);
  expect(await lightOfFront()).toBeLessThan(0.15);
  await pull(page, -40, 0);
  await expect.poll(lightOfFront, SLOW).toBeGreaterThan(0.75);
  await expect(sentence).toHaveCSS("opacity", "0");
  // The lights have come on: the next visit is not a first one.
  expect(await page.evaluate(() => localStorage.getItem("rupa.seen"))).toBe("1");
});

test("takes a press on the panel the sentence stands over", async ({ page }) => {
  once(page);
  await open(page, { storage: {} });
  await page.waitForTimeout(2000);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height * 0.15);
  await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
});

test("goes on down to the lower edge, where a panel takes a press as elsewhere", async ({ page }) => {
  once(page);
  await open(page);
  const { width, height } = page.viewportSize()!;
  // A point just above the edge, on a panel of the row that the window cuts.
  const y = height - 4;
  const under = (await report(page)).slabs
    .map(({ slug, quad }) => {
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      return { slug, x: (Math.min(...xs) + Math.max(...xs)) / 2, top: Math.min(...ys), bottom: Math.max(...ys) };
    })
    .find((box) => box.x > 40 && box.x < width - 340 && box.top < y - 30 && box.bottom > y + 2)!;
  expect(under, "a panel runs over the lower edge").toBeDefined();
  await page.mouse.click(under.x, y);
  await expect(page).toHaveURL(new RegExp(`/themes/${under.slug}$`), SLOW);
});

test("opens at the place it is given back", async ({ page }) => {
  once(page);
  await open(page);
  await page.evaluate(() => window.__rupaCanvas!.setPlace({ column: 2, row: 0 }));
  await front(page).toBe("sample-toy");
  const place = await page.evaluate(() => window.__rupaCanvas!.getPlace());
  expect(place.column).toBeCloseTo(2, 2);
  expect(place.row).toBeCloseTo(0, 2);
  // Another size of window keeps the place.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - 40, height: height - 40 });
  await front(page).toBe("sample-toy");
});

test("neither runs on nor drifts under reduced motion, and waits to be played", async ({ page }) => {
  once(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  expect(await report(page)).toMatchObject({ paused: true, playing: [] });
  const { width, height } = page.viewportSize()!;
  // A quick throw, which would otherwise run on.
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 - 150, height / 2, { steps: 3 });
  await page.mouse.up();
  await still(page);
  const { place } = await report(page);
  await page.waitForTimeout(7000);
  const later = await report(page);
  expect(later.drifting).toBe(false);
  expect(later.place).toEqual(place);
});

test("drifts when it is left alone, until it is touched", async ({ page }) => {
  once(page);
  await open(page);
  await expect.poll(async () => (await report(page)).drifting, SLOW).toBe(true);
  const { place } = await report(page);
  await expect.poll(async () => (await report(page)).place.column, SLOW).toBeGreaterThan(place.column);
  await pull(page, -20, 0);
  expect((await report(page)).drifting).toBe(false);
});

test("steps down on a device that cannot keep up, and then gives way to the grid", async ({ page }) => {
  once(page);
  await openCanvas(page, { governor: true });
  // Work that leaves less than a frame's time, on top of what software takes to draw.
  await page.evaluate(() => {
    requestAnimationFrame(function burn() {
      const until = performance.now() + 36;
      while (performance.now() < until) {}
      requestAnimationFrame(burn);
    });
  });
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", { timeout: 90_000 });
  await expect(page.locator(".room canvas")).toHaveCount(0);
});
