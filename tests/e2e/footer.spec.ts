// The band along the lower edge of the gallery is its footer (PRD, FR-20; DESIGN.md,
// Footer): one line on every screen, over whatever lies behind it, and in nothing's way.
import { expect, test, type Page } from "@playwright/test";
import { frontBox, openCanvas, report, SLOW, still } from "./gallery-page";

const band = (page: Page) => page.getByRole("contentinfo");

const LINKS = [
  ["MIT licence", "https://github.com/raviloartanza/rupa/blob/main/LICENSE"],
  ["GitHub", "https://github.com/raviloartanza/rupa"],
  ["Contact", "https://piloo.site/#contacts"],
] as const;

/** One line along the lower edge, each thing of it to be read and to be pressed. */
async function oneLine(page: Page) {
  const read = await band(page).evaluate((footer) => ({
    band: footer.getBoundingClientRect().toJSON() as DOMRect,
    window: [window.innerWidth, window.innerHeight],
    ground: getComputedStyle(footer).backgroundColor,
    things: [...footer.children].map((thing) => {
      const box = thing.getBoundingClientRect();
      return { name: thing.textContent!, link: thing.tagName === "A", middle: box.y + box.height / 2, left: box.left, right: box.right, height: box.height, size: parseFloat(getComputedStyle(thing).fontSize), over: thing.scrollWidth - thing.clientWidth };
    }),
  }));
  const [width, height] = read.window;
  expect(read.things.map((thing) => thing.name)).toEqual([expect.stringMatching(/^(v\d+\.\d+\.\d+|[0-9a-f]{7,}|dev)/), "MIT licence", "GitHub", "Contact"]);
  expect([read.band.left, read.band.right, read.band.bottom]).toEqual([0, width, height]);
  expect(read.band.height).toBeLessThanOrEqual(56);
  // A ground of its own, with nothing let through: no caption is read through its words.
  expect(read.ground).not.toMatch(/rgba\([^)]*, 0(\.\d+)?\)$|\/ 0(\.\d+)?\)$|transparent/);
  for (const thing of read.things) {
    expect(Math.abs(thing.middle - read.things[0].middle), `${thing.name} is on the line`).toBeLessThan(1);
    expect(thing.left, thing.name).toBeGreaterThanOrEqual(0);
    expect(thing.right, thing.name).toBeLessThanOrEqual(width);
    expect(thing.size, thing.name).toBeGreaterThanOrEqual(14);
    expect(thing.over, thing.name).toBeLessThanOrEqual(0);
    if (thing.link) expect(thing.height, thing.name).toBeGreaterThanOrEqual(44);
  }
}

test("is one line of the version, the licence, GitHub, and Contact, with no name and no logo", async ({ page }) => {
  await page.goto("/");
  await expect(band(page)).toBeVisible();
  for (const [name, href] of LINKS) await expect(band(page).getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  await expect(band(page)).not.toContainText(/Ravilo|Rupa|Piloo/);
  await expect(band(page).locator("img, svg")).toHaveCount(0);
  await oneLine(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await oneLine(page);
});

test("stands under the canvas's front panel and its name, and leaves as the room is flown through", async ({ page }) => {
  test.setTimeout(120_000);
  await openCanvas(page);
  await still(page);
  await oneLine(page);
  // The theme in front and its name stand clear of the band and of the soft edge above it.
  const panel = await frontBox(page);
  const slug = (await report(page)).front;
  const name = page.locator(`[data-slug="${slug}"][data-shown]`);
  await expect(name.first()).toBeVisible();
  const top = (await band(page).boundingBox())!.y - 24;
  expect(panel.top + panel.height).toBeLessThan(top);
  for (const box of await name.all()) {
    const under = (await box.boundingBox())!;
    expect(under.y + under.height).toBeLessThanOrEqual(top);
  }
  await expect(band(page)).not.toHaveAttribute("inert", "", SLOW);
});

test("hides nothing for good at the end of the flat page", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  const last = page.locator(".themes li:not([data-out])").last();
  const [panel, footer] = await Promise.all([last.boundingBox(), band(page).boundingBox()]);
  expect(panel!.y + panel!.height).toBeLessThanOrEqual(footer!.y);
});

// Only what is drawn over the room takes a press where the canvas stands: the band has to say
// that it is.
test("lets each of its links be pressed where the canvas stands", async ({ page }) => {
  test.setTimeout(120_000);
  await openCanvas(page);
  await still(page);
  await expect(page.locator(".foot")).toHaveCSS("opacity", "1");
  // What a press on the middle of each link would reach.
  const taken = await band(page)
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => {
        const box = link.getBoundingClientRect();
        const under = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return link.contains(under) ? link.textContent : under?.tagName;
      }),
    );
  expect(taken).toEqual(LINKS.map(([name]) => name));
});
