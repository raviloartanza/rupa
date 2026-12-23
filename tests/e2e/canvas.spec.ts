// The endless canvas, on its lab page, at the three sizes. These browsers draw WebGL in
// software, where the canvas does not start by itself: each test says there is a graphics
// card. Frames are slow here, so nothing is judged by a clock; the governor, which judges
// by one, is off except where it is what is tested.

import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import type { CanvasReport } from "../../src/canvas/types";

// Every test draws a room in software.
test.describe.configure({ timeout: 150_000 });

/** What is the same at every size runs at one: each of these tests is slow to draw. */
const once = (page: Page) => test.skip(page.viewportSize()!.width < 1024, "the same at every size");

const SLOW = { timeout: 30_000 };

async function open(page: Page, query = "", { card = true } = {}) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  if (card) await page.addInitScript(() => (window.__rupaGraphicsCard = true));
  // What a test asks for comes first, so that it is what counts.
  await page.goto(`/lab/canvas?${query}&strip=0&governor=off`);
  if (card) await said(page, "ready");
  return errors;
}

const said = (page: Page, what: string, timeout = SLOW.timeout) =>
  expect.poll(() => page.evaluate(() => window.__canvasLog ?? []), { timeout }).toContain(what);

const report = (page: Page): Promise<CanvasReport> => page.evaluate(() => window.__canvas!.inspect());

const front = (page: Page) => expect.poll(async () => (await report(page)).front, SLOW);

const still = (page: Page) => expect.poll(async () => (await report(page)).moving, SLOW).toBe(false);

/** The box on screen of the panel in front. */
async function frontBox(page: Page) {
  const { front: slug, slabs } = await report(page);
  const { width } = page.viewportSize()!;
  const boxes = slabs
    .filter((slab) => slab.slug === slug && !slab.ghost)
    .map(({ quad }) => {
      const xs = quad.map((point) => point.x);
      const ys = quad.map((point) => point.y);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
    })
    .sort((a, b) => Math.abs(a.left + a.width / 2 - width / 2) - Math.abs(b.left + b.width / 2 - width / 2));
  return boxes[0];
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
const PANEL: Record<number, [number, number]> = { 1440: [800, 500], 820: [640, 400], 390: [281, 608] };

/** A size as it should be, or a little larger: a slab that answers stands nearer. */
function expectSize(measured: number, size: number) {
  expect(measured).toBeGreaterThan(size - 1.5);
  expect(measured).toBeLessThan(size * 1.03);
}

/** How far a box stands from the middle of the window, across. A living canvas drifts. */
const offMiddle = (page: Page, box: { left: number; width: number }) =>
  Math.abs(box.left + box.width / 2 - page.viewportSize()!.width / 2);

test("opens on the first panel, at its size, with its name under it", async ({ page }) => {
  const errors = await open(page);
  await front(page).toBe("aurora");
  const [width, height] = PANEL[page.viewportSize()!.width];
  const box = await frontBox(page);
  expectSize(box.width, width);
  expectSize(box.height, height);
  expect(offMiddle(page, box)).toBeLessThan(2);
  const label = page.locator('[data-slug="aurora"][data-shown]');
  await expect(label).toContainText("Northlight");
  await expect(label).toContainText("Work tools · Finance");
  const { slabs } = await report(page);
  expect(slabs.length).toBeGreaterThan(4);
  expect(errors).toEqual([]);
});

test("is hidden from assistive technology", async ({ page }) => {
  once(page);
  await open(page);
  await expect(page.locator("main canvas").locator("..")).toHaveAttribute("aria-hidden", "true");
});

test("does not start where WebGL is drawn in software", async ({ page }) => {
  once(page);
  await open(page, "", { card: false });
  await said(page, "unsupported: software");
  await expect(page.locator("main canvas")).toHaveCount(0);
});

test("is taken down whole and built again", async ({ page }) => {
  once(page);
  const errors = await open(page, "strip=1");
  await page.getByRole("button", { name: "Rebuild" }).click();
  await expect.poll(() => page.evaluate(() => window.__canvasLog!.filter((line) => line === "ready").length), SLOW).toBe(2);
  await expect(page.locator("main canvas")).toHaveCount(1);
  expect(await page.locator("video").count()).toBeLessThanOrEqual(15);
  expect(errors).toEqual([]);
});

test("plays the previews in view, and pause stops them all", async ({ page }) => {
  await open(page, "strip=1");
  const playing = () => report(page).then((r) => r.playing.length);
  await expect.poll(playing, SLOW).toBeGreaterThanOrEqual(1);
  // A phone holds one video, a laptop several.
  if (page.viewportSize()!.width < 768) expect(await playing()).toBe(1);
  else await expect.poll(playing, SLOW).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect.poll(playing, SLOW).toBe(0);
  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(playing, SLOW).toBeGreaterThanOrEqual(1);
});

test("follows a drag in any direction and goes on for ever", async ({ page }) => {
  await open(page);
  const start = await report(page);
  await pull(page, -260, -180);
  await still(page);
  const after = await report(page);
  // A laptop's canvas rests where it is left; a touch screen's settles on a panel.
  expect([after.place.column, after.place.row]).not.toEqual([start.place.column, start.place.row]);
  if (page.viewportSize()!.width >= 1024) {
    expect(after.place.column).toBeGreaterThan(start.place.column);
    expect(after.place.row).toBeGreaterThan(start.place.row);
  }
  await said(page, "move");
  // Far off in the other direction there is as much to see, and it moves on from there.
  await page.evaluate(() => {
    window.__canvas!.setPlace({ column: -4000, row: 2500 });
    window.__canvas!.glide(-700, 500);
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
  await front(page).toBe("paper");
  // At rest in the middle it answers, as a panel pointed at does elsewhere: it comes nearer.
  const [width] = PANEL[page.viewportSize()!.width];
  await expect.poll(async () => (await frontBox(page)).width, SLOW).toBeGreaterThan(width + 1);
  expect(offMiddle(page, await frontBox(page))).toBeLessThan(3);
});

test("moves by one panel with the arrow keys", async ({ page }) => {
  once(page);
  await open(page);
  await page.keyboard.press("ArrowRight");
  await front(page).toBe("paper");
  await still(page);
  await page.keyboard.press("ArrowLeft");
  await front(page).toBe("aurora");
  await page.keyboard.press("ArrowLeft");
  await front(page).toBe("stage");
});

test("moves with a wheel", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1024, "a wheel is a laptop's");
  await open(page);
  const { place } = await report(page);
  await page.mouse.move(720, 450);
  await page.mouse.wheel(424, 0);
  await expect.poll(async () => (await report(page)).place.column, SLOW).toBeCloseTo(place.column + 0.5, 1);
});

test("flies to a panel, and picks one by chance", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => window.__canvas!.flyTo("comic"))).toBe(true);
  await front(page).toBe("comic");
  expect(offMiddle(page, await frontBox(page))).toBeLessThan(4);
  const picked = await page.evaluate(() => window.__canvas!.pick());
  expect(picked).not.toBe("comic");
  await front(page).toBe(picked);
});

test("gathers what matches, sends the rest into the dark, and comes back to the place left", async ({ page }) => {
  await open(page, "strip=1");
  await pull(page, -120, -90);
  await still(page);
  const left = (await report(page)).place;
  await page.getByRole("combobox", { name: "Match" }).selectOption("Finance");
  await expect.poll(async () => (await report(page)).matches, SLOW).toEqual(["aurora", "toy"]);
  await still(page);
  await expect
    .poll(async () => {
      const { slabs } = await report(page);
      return slabs.filter((slab) => !slab.ghost).map((slab) => slab.slug).sort();
    }, SLOW)
    .toEqual(["aurora", "toy"]);
  // The rest have gone dark.
  await expect.poll(async () => (await report(page)).slabs.every((slab) => !slab.ghost || slab.light < 0.2), SLOW).toBe(true);
  // "Pick for me" stays among the matches.
  expect(["aurora", "toy"]).toContain(await page.evaluate(() => window.__canvas!.pick()));
  await page.getByRole("combobox", { name: "Match" }).selectOption("All panels");
  await expect.poll(async () => (await report(page)).matches, SLOW).toBeNull();
  await still(page);
  await expect.poll(async () => (await report(page)).place.column, SLOW).toBeCloseTo(left.column, 2);
  expect((await report(page)).place.row).toBeCloseTo(left.row, 2);
  expect((await report(page)).slabs.every((slab) => !slab.ghost)).toBe(true);
});

test("goes dark when nothing matches", async ({ page }) => {
  once(page);
  await open(page);
  await page.evaluate(() => window.__canvas!.setMatches([]));
  await front(page).toBeNull();
  await expect.poll(async () => (await report(page)).slabs.every((slab) => slab.ghost && slab.light < 0.2), SLOW).toBe(true);
  expect(await page.evaluate(() => window.__canvas!.pick())).toBeNull();
  await page.evaluate(() => window.__canvas!.setMatches(null));
  await front(page).toBe("aurora");
});

test("flies into a panel until it covers the window, and back to where it was", async ({ page }) => {
  await open(page);
  const { width, height } = page.viewportSize()!;
  const before = await frontBox(page);
  await page.mouse.click(before.left + before.width / 2, before.top + before.height / 2);
  await said(page, "press aurora");
  await said(page, "entered aurora");
  await expect.poll(async () => (await report(page)).inside).toBe(1);
  await expect
    .poll(async () => {
      const box = await frontBox(page);
      return [box.width >= width - 1, box.height >= height - 1, Math.min(box.width - width, box.height - height) < 1.5];
    }, SLOW)
    .toEqual([true, true, true]);
  // Only its own preview plays on, for the page that will stand under it.
  await expect.poll(async () => (await report(page)).playing, SLOW).toEqual(["aurora"]);
  await page.keyboard.press("Escape");
  await said(page, "left");
  await expect.poll(async () => Math.abs((await frontBox(page)).width - before.width), SLOW).toBeLessThan(before.width * 0.03);
  expect(Math.abs((await frontBox(page)).left - before.left)).toBeLessThan(before.width * 0.03);
});

test("fades away over the page under it, sleeps, and comes back to fly out", async ({ page }) => {
  await open(page, "entered=comic");
  const report_ = await report(page);
  expect(report_.inside).toBe(1);
  expect(report_.front).toBe("comic");
  await page.evaluate(() => window.__canvas!.reveal());
  expect(await report(page)).toMatchObject({ asleep: true, playing: [] });
  const { frames } = await report(page);
  await page.waitForTimeout(400);
  expect((await report(page)).frames).toBe(frames);
  expect(await page.evaluate(() => window.__canvas!.back())).toBe(true);
  expect(await report(page)).toMatchObject({ asleep: false, inside: 0, front: "comic" });
});

test("settles a fade that is turned back, and enters one panel at a time", async ({ page }) => {
  once(page);
  await open(page, "entered=comic");
  // Without the promise settling, this never returns.
  await page.evaluate(async () => {
    const faded = window.__canvas!.reveal();
    void window.__canvas!.back();
    await faded;
  });
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  expect(await page.evaluate(() => window.__canvas!.enter("comic"))).toBe(true);
  expect(await page.evaluate(() => window.__canvas!.enter("paper"))).toBe(false);
  expect((await report(page)).front).toBe("comic");
});

test("draws a preview as a page shows it", async ({ page }) => {
  once(page);
  await open(page);
  expect(await page.evaluate(() => window.__canvas!.flyTo("toy"))).toBe(true);
  await expect.poll(async () => (await report(page)).playing, SLOW).toContain("toy");
  expect(await page.evaluate(() => window.__canvas!.enter("toy"))).toBe(true);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__canvas!.setPaused(true));
  await page.waitForTimeout(800);
  const { width, height } = page.viewportSize()!;
  // Points of its plain ground, as parts of the window.
  const points = [
    [0.5, 0.06],
    [0.97, 0.5],
    [0.03, 0.6],
  ];
  const expected = await page.evaluate((points) => {
    const video = [...document.querySelectorAll("video")].find((one) => one.src.includes("/toy-"))!;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d")!;
    context.drawImage(video, 0, 0);
    const scale = Math.max(innerWidth / video.videoWidth, innerHeight / video.videoHeight);
    return points.map(([x, y]) => {
      const at = [
        video.videoWidth / 2 + ((x - 0.5) * innerWidth) / scale,
        video.videoHeight / 2 + ((y - 0.5) * innerHeight) / scale,
      ];
      return [...context.getImageData(at[0], at[1], 1, 1).data].slice(0, 3);
    });
  }, points);
  const shot = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const dpr = shot.info.width / width;
  points.forEach(([x, y], i) => {
    const offset = (Math.floor(y * height * dpr) * shot.info.width + Math.floor(x * width * dpr)) * 3;
    const drawn = [...shot.data.subarray(offset, offset + 3)];
    drawn.forEach((value, channel) => expect(Math.abs(value - expected[i][channel]), `point ${i}`).toBeLessThanOrEqual(6));
  });
});

test("turns the lights of the room up and down", async ({ page }) => {
  once(page);
  await open(page);
  // A spot of bare floor, at the lower corner.
  const spot = async () => {
    const { height } = page.viewportSize()!;
    const buffer = await page.screenshot({ clip: { x: 4, y: height - 6, width: 2, height: 2 } });
    return (await sharp(buffer).removeAlpha().raw().toBuffer())[0];
  };
  expect(await spot()).toBeLessThan(60);
  await page.evaluate(() => window.__canvas!.setMode("light"));
  await expect.poll(spot, SLOW).toBeGreaterThan(180);
  await page.evaluate(() => window.__canvas!.setMode("dark"));
  await expect.poll(spot, SLOW).toBeLessThan(60);
});

test("lights the panels around the sentence on a first visit, and the rest once it is moved", async ({ page }) => {
  await open(page, "opening");
  const sentence = page.getByRole("heading", { name: "Pick a look. Your agent builds it." });
  await expect(sentence).toBeVisible();
  const lightOfFront = () => report(page).then((r) => Math.max(...r.slabs.filter((slab) => slab.slug === "aurora").map((slab) => slab.light)));
  await page.waitForTimeout(2000);
  // The panel directly behind the sentence is held darkest, so its words do not cross it.
  expect(await lightOfFront()).toBeGreaterThan(0.05);
  expect(await lightOfFront()).toBeLessThan(0.15);
  await pull(page, -40, 0);
  await said(page, "move");
  await expect.poll(lightOfFront, SLOW).toBeGreaterThan(0.75);
  await expect(sentence).toHaveCSS("opacity", "0");
});

test("takes a press on the panel the sentence stands over", async ({ page }) => {
  once(page);
  await open(page, "opening");
  await page.waitForTimeout(2000);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height * 0.15);
  await said(page, "press aurora");
});

test("blurs what the floor mirrors right up to its edge", async ({ page }) => {
  // The previews wait here, so the same stills stand above the floor in every run.
  await open(page, "reduced");
  await page.addStyleTag({ content: "main > button { visibility: hidden }" });
  await page.waitForTimeout(3000);
  const { width, height } = page.viewportSize()!;
  // The floor takes the lowest 14% of the window, 8% on a phone; its edge has a hairline.
  const top = Math.round(height * (width < 768 ? 0.92 : 0.86));
  const shot = await page.screenshot({ clip: { x: 0, y: top + 3, width, height: 14 }, scale: "css" });
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // A sharp mirror, or its points showing as stairs, steps hard from one pixel to the next.
  let hardest = 0;
  for (let y = 0; y < info.height - 1; y++) {
    for (let x = 0; x < info.width - 1; x++) {
      for (let channel = 0; channel < 3; channel++) {
        const at = (y * info.width + x) * 3 + channel;
        hardest = Math.max(hardest, Math.abs(data[at] - data[at + 3]), Math.abs(data[at] - data[at + info.width * 3]));
      }
    }
  }
  expect(hardest).toBeLessThanOrEqual(5);
});

test("opens at the place it is given back", async ({ page }) => {
  once(page);
  await open(page);
  await page.evaluate(() => window.__canvas!.setPlace({ column: 2, row: 0 }));
  await front(page).toBe("toy");
  const place = await page.evaluate(() => window.__canvas!.getPlace());
  expect(place.column).toBeCloseTo(2, 5);
  expect(place.row).toBeCloseTo(0, 5);
  // Another size of window keeps the place.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - 40, height: height - 40 });
  await front(page).toBe("toy");
});

test("neither runs on nor drifts under reduced motion, and waits to be played", async ({ page }) => {
  once(page);
  await open(page, "reduced");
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

test("steps down on a device that cannot keep up, and then says so", async ({ page }) => {
  once(page);
  await open(page, "governor=on&strip=1");
  await page.getByRole("button", { name: "Slow device" }).click();
  // Four judgements, each after a moment unjudged.
  await said(page, "too slow", 60_000);
  expect((await report(page)).quality).toBe(3);
});
