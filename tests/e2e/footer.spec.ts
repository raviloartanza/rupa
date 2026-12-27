// The gallery's footer (PRD, FR-20; DESIGN.md, Footer): a slim capsule of the version, the
// licence, GitHub, and Contact, at the right edge half way up on a laptop, one row in the
// middle of the lower edge on a tablet and a phone, over whatever lies behind it and in
// nothing's way.
import { expect, test, type Page } from "@playwright/test";
import { frontBox, openCanvas, report, still } from "./gallery-page";

const footer = (page: Page) => page.getByRole("contentinfo");
const laptop = (page: Page) => page.viewportSize()!.width >= 1024;

const LINKS = [
  ["MIT licence", "https://github.com/raviloartanza/rupa/blob/main/LICENSE"],
  ["GitHub", "https://github.com/raviloartanza/rupa"],
  ["Contact", "https://piloo.site/#contacts"],
] as const;

/** The capsule in its place, each thing of it to be read and to be pressed, a divider between. */
async function capsule(page: Page) {
  const read = await footer(page).evaluate((element) => ({
    box: element.getBoundingClientRect().toJSON() as DOMRect,
    window: [window.innerWidth, window.innerHeight],
    ground: getComputedStyle(element).backgroundColor,
    things: [...element.children].map((thing) => {
      const box = thing.getBoundingClientRect();
      const line = getComputedStyle(thing, "::before");
      return {
        name: thing.textContent!,
        link: thing.tagName === "A",
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        width: box.width,
        height: box.height,
        size: parseFloat(getComputedStyle(thing).fontSize),
        over: thing.scrollWidth - thing.clientWidth,
        divider: line.content === "none" ? null : [parseFloat(line.width), parseFloat(line.height)],
      };
    }),
  }));
  const [width, height] = read.window;
  const size = `${width}x${height}`;
  expect(read.things.map((thing) => thing.name)).toEqual([expect.stringMatching(/^(v\d+\.\d+\.\d+|[0-9a-f]{7,}|dev)/), "MIT licence", "GitHub", "Contact"]);
  // A ground of its own, with nothing let through.
  expect(read.ground).not.toMatch(/rgba\([^)]*, 0(\.\d+)?\)$|\/ 0(\.\d+)?\)$|transparent/);
  expect(read.box.x).toBeGreaterThanOrEqual(8);
  expect(read.box.x + read.box.width).toBeLessThanOrEqual(width - 8);
  const upright = width >= 1024;
  if (upright) {
    expect(Math.abs(width - (read.box.x + read.box.width) - 20), size).toBeLessThan(1);
    expect(Math.abs(read.box.y + read.box.height / 2 - height / 2), size).toBeLessThan(1);
    expect(read.box.width, size).toBeLessThanOrEqual(120);
  } else {
    expect(Math.abs(read.box.x + read.box.width / 2 - width / 2), size).toBeLessThan(1);
    expect(Math.abs(height - (read.box.y + read.box.height) - 12), size).toBeLessThan(1);
    expect(read.box.height, size).toBeLessThanOrEqual(56);
  }
  for (const [at, thing] of read.things.entries()) {
    expect(Math.abs(upright ? thing.x - read.things[0].x : thing.y - read.things[0].y), `${thing.name} is on the line, ${size}`).toBeLessThan(1);
    expect(thing.size, thing.name).toBeGreaterThanOrEqual(14);
    expect(thing.over, `${thing.name}, ${size}`).toBeLessThanOrEqual(0);
    if (thing.link) {
      expect(thing.height, thing.name).toBeGreaterThanOrEqual(44);
      expect(thing.width, thing.name).toBeGreaterThanOrEqual(44);
    }
    // A thin line between each, lying where they stand under one another.
    if (!at) expect(thing.divider).toBeNull();
    else expect(thing.divider![upright ? 1 : 0], thing.name).toBe(1);
  }
}

test("is a slim capsule of the version, the licence, GitHub, and Contact, with no name and no logo", async ({ page }) => {
  await page.goto("/");
  await expect(footer(page)).toBeVisible();
  for (const [name, href] of LINKS) await expect(footer(page).getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  await expect(footer(page)).not.toContainText(/Ravilo|Rupa|Piloo/);
  await expect(footer(page).locator("img, svg")).toHaveCount(0);
  await capsule(page);
  for (const size of laptop(page) ? [{ width: 1024, height: 500 }, { width: 1920, height: 1080 }] : [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await capsule(page);
  }
});

// Where it lies over the panel in front, or its name, it is in the way of what is looked at.
test("never covers the panel in front nor its name", async ({ page }) => {
  test.setTimeout(150_000);
  await openCanvas(page);
  await still(page);
  await capsule(page);
  const panel = await frontBox(page);
  const slug = (await report(page)).front;
  const name = page.locator(`[data-slug="${slug}"][data-shown]`);
  await expect(name.first()).toBeVisible();
  const own = (await footer(page).boundingBox())!;
  const clear = (box: { x: number; y: number; width: number; height: number }) => box.x + box.width <= own.x || box.x >= own.x + own.width || box.y + box.height <= own.y || box.y >= own.y + own.height;
  expect(clear({ x: panel.left, y: panel.top, width: panel.width, height: panel.height })).toBe(true);
  for (const box of await name.all()) expect(clear((await box.boundingBox())!)).toBe(true);
});

test("hides nothing for good on the flat page", async ({ page }) => {
  await page.goto("/");
  const own = (await footer(page).boundingBox())!;
  const covered = () =>
    page.locator(".themes li:not([data-out]) a").evaluateAll(
      (links, own) =>
        links.filter((link) => {
          const box = link.getBoundingClientRect();
          return box.right > own.x && box.left < own.x + own.width && box.bottom > own.y && box.top < own.y + own.height;
        }).length,
      own,
    );
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  // At the end of the page nothing is left under it, and beside it on a laptop nothing ever is.
  expect(await covered()).toBe(0);
  if (laptop(page)) {
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }));
    expect(await covered()).toBe(0);
  }
});

// Only what is drawn over the room takes a press where the canvas stands: the capsule has to
// say that it is. A drag that begins on it is the room's all the same.
test("lets each of its links be pressed, and gives a drag to the room", async ({ page }) => {
  test.setTimeout(150_000);
  await openCanvas(page);
  await still(page);
  await expect(page.locator(".foot")).toHaveCSS("opacity", "1");
  // What a press on the middle of each link would reach.
  const taken = await footer(page)
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => {
        const box = link.getBoundingClientRect();
        const under = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return link.contains(under) ? link.textContent : under?.tagName;
      }),
    );
  expect(taken).toEqual(LINKS.map(([name]) => name));

  const from = (await footer(page).getByRole("link", { name: "GitHub" }).boundingBox())!;
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  const { place } = await report(page);
  if (laptop(page)) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 300, y, { steps: 6 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, at?: number) => session.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: at === undefined ? [] : [{ x: at, y }] });
    await touch("touchStart", x);
    for (let step = 1; step <= 6; step++) await touch("touchMove", x - step * 30);
    await touch("touchEnd");
  }
  await expect.poll(async () => JSON.stringify((await report(page)).place)).not.toBe(JSON.stringify(place));
  await expect(page).toHaveURL(/\/$/);
});
