// The gallery's footer (PRD, FR-20; DESIGN.md, Footer): a slim capsule of the version, the
// licence, GitHub, and Contact, one row in the lower right corner on a laptop and in the middle
// of the lower edge on a tablet and a phone, of glass that lets colours through and no words.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { frontBox, openCanvas, report, still } from "./gallery-page";

const footer = (page: Page) => page.getByRole("contentinfo");
const laptop = (page: Page) => page.viewportSize()!.width >= 1024;

const LINKS = [
  ["MIT licence", "https://github.com/raviloartanza/rupa/blob/main/LICENSE"],
  ["GitHub", "https://github.com/raviloartanza/rupa"],
  ["Contact", "https://piloo.site/#contacts"],
] as const;

const VERSION = /^Rupa (v\d+\.\d+\.\d+|[0-9a-f]{7,}|dev)/;

/** The capsule in its place, each thing of it to be read and to be pressed, a divider between. */
async function capsule(page: Page) {
  const read = await footer(page).evaluate((element) => ({
    box: element.getBoundingClientRect().toJSON() as DOMRect,
    window: [window.innerWidth, window.innerHeight],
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
  expect(read.things.map((thing) => thing.name)).toEqual([expect.stringMatching(VERSION), "MIT licence", "GitHub", "Contact"]);
  expect(read.box.x, size).toBeGreaterThanOrEqual(8);
  expect(read.box.x + read.box.width, size).toBeLessThanOrEqual(width - 8);
  expect(read.box.height, size).toBeLessThanOrEqual(56);
  if (width >= 1024) {
    expect(Math.abs(width - (read.box.x + read.box.width) - 20), size).toBeLessThan(1);
    expect(Math.abs(height - (read.box.y + read.box.height) - 20), size).toBeLessThan(1);
  } else {
    expect(Math.abs(read.box.x + read.box.width / 2 - width / 2), size).toBeLessThan(1);
    expect(Math.abs(height - (read.box.y + read.box.height) - 12), size).toBeLessThan(1);
  }
  for (const [at, thing] of read.things.entries()) {
    expect(Math.abs(thing.y - read.things[0].y), `${thing.name} is in the row, ${size}`).toBeLessThan(1);
    expect(thing.size, thing.name).toBeGreaterThanOrEqual(14);
    expect(thing.over, `${thing.name}, ${size}`).toBeLessThanOrEqual(0);
    if (thing.link) {
      expect(thing.height, thing.name).toBeGreaterThanOrEqual(44);
      expect(thing.width, thing.name).toBeGreaterThanOrEqual(44);
    }
    // A thin line between each.
    if (!at) expect(thing.divider).toBeNull();
    else expect(thing.divider![0], thing.name).toBe(1);
  }
}

test("is one row of the version, the licence, GitHub, and Contact, with no logo and no other name", async ({ page }) => {
  await page.goto("/");
  await expect(footer(page)).toBeVisible();
  for (const [name, href] of LINKS) await expect(footer(page).getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  await expect(footer(page)).not.toContainText(/Ravilo|Piloo/);
  await expect(footer(page).locator("img, svg")).toHaveCount(0);
  await capsule(page);
  const sizes = laptop(page)
    ? [{ width: 1024, height: 500 }, { width: 1536, height: 695 }, { width: 1920, height: 1080 }]
    : [{ width: 320, height: 568 }, { width: 428, height: 926 }, { width: 844, height: 390 }];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await capsule(page);
    // The longest it gets: on staging, after a release.
    const version = footer(page).locator(".foot-version");
    const own = await version.textContent();
    await version.evaluate((element) => (element.textContent = "Rupa v12.10.10 · abc1234"));
    await capsule(page);
    await version.evaluate((element, own) => (element.textContent = own), own);
  }
});

/** The drawn pixels inside the capsule, with its own words and lines taken away. */
async function ground(page: Page) {
  const bare = await page.addStyleTag({ content: ".foot, .foot * { color: transparent !important } .foot > *::before { opacity: 0 }" });
  const box = (await footer(page).boundingBox())!;
  // Inside the rounded ends and clear of the edge.
  const clip = { x: box.x + 22, y: box.y + 8, width: box.width - 44, height: box.height - 16 };
  const { data, info } = await sharp(await page.screenshot({ clip, animations: "disabled", scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  await bare.evaluate((element) => (element as HTMLStyleElement).remove());
  const pixels: number[][] = [];
  for (let at = 0; at < data.length; at += 3) pixels.push([data[at], data[at + 1], data[at + 2]]);
  return { pixels, width: info.width };
}

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (one: number[], other: number[]) => {
  const [high, low] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

/** The words' colour as the browser draws it. */
const ink = (page: Page) =>
  footer(page).evaluate((element) => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.fillStyle = getComputedStyle(element).color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });

/** The flat page, once its script has taken it over: what is put into it before that is lost. */
async function flat(page: Page) {
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
}

/** Lays something of the size of the window behind the footer, over the room and the page. */
async function behind(page: Page, style: string, text = "") {
  await page.evaluate(
    ([style, text]) => {
      let under = document.getElementById("behind");
      if (!under) {
        under = document.createElement("div");
        under.id = "behind";
        document.querySelector(".foot")!.before(under);
      }
      under.style.cssText = `position:fixed;inset:0;z-index:1;overflow:hidden;${style}`;
      under.textContent = text;
      // Drawn before it is looked at: the blur is made of what was painted.
      return new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
    },
    [style, text],
  );
}

test("keeps its words clear over a white, a black, and a red panel, in both modes", async ({ page }) => {
  await flat(page);
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    for (const panel of ["#fff", "#000", "#e00000"]) {
      await behind(page, `background:${panel}`);
      const colour = await ink(page);
      const worst = Math.min(...(await ground(page)).pixels.map((pixel) => contrast(colour, pixel)));
      expect(worst, `${mode} over ${panel}`).toBeGreaterThanOrEqual(4.5);
      // Under a pointer too.
      if (!laptop(page)) continue;
      await footer(page).getByRole("link", { name: "GitHub" }).hover();
      const link = (await footer(page).getByRole("link", { name: "GitHub" }).boundingBox())!;
      const shot = await sharp(await page.screenshot({ clip: { x: link.x + 3, y: link.y + 12, width: 2, height: 2 } })).removeAlpha().raw().toBuffer();
      expect(contrast(colour, [...shot.subarray(0, 3)]), `${mode} over ${panel}, under a pointer`).toBeGreaterThanOrEqual(4.5);
      await page.mouse.move(10, 300);
    }
  }
});

test("lets colours through, and no word", async ({ page }) => {
  await flat(page);
  await behind(page, "background:#e00000");
  const red = (await ground(page)).pixels[0];
  await behind(page, "background:#0000e0");
  const blue = (await ground(page)).pixels[0];
  // The colour of what is behind is seen in it, strongly: it is a pane of glass, not a plate.
  expect(red[0] - blue[0]).toBeGreaterThan(90);
  expect(blue[2] - red[2]).toBeGreaterThan(90);
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    // Lines of a name, in the size the names of panels are written in and larger.
    for (const size of [14, 32]) {
      await behind(page, `background:${mode === "dark" ? "#000" : "#fff"};color:${mode === "dark" ? "#fff" : "#000"};font:700 ${size}px/1.1 sans-serif`, "Northlight ".repeat(3000));
      // A letter that can be read steps hard from one pixel to the next: here nothing does,
      // though one stretch may be a shade darker than another.
      const { pixels, width } = await ground(page);
      let hardest = 0;
      pixels.forEach((pixel, at) => {
        for (const next of [(at + 1) % width ? pixels[at + 1] : undefined, pixels[at + width]]) {
          if (next) hardest = Math.max(hardest, ...pixel.map((value, channel) => Math.abs(value - next[channel])));
        }
      });
      expect(hardest, `${mode}, ${size} px`).toBeLessThanOrEqual(5);
    }
  }
});

test("has a lit edge on top, and lowers what lies behind in the dark", async ({ page }) => {
  await flat(page);
  const read = () => footer(page).evaluate((element) => [getComputedStyle(element).backdropFilter, getComputedStyle(element).boxShadow]);
  expect((await read())[1]).toContain("0px 1px 0px 0px inset");
  await page.emulateMedia({ colorScheme: "dark" });
  // The page hears of the system's light a moment later.
  await expect.poll(async () => (await read())[0]).toBe("blur(14px) saturate(1.8) contrast(0.9) brightness(0.58)");
  // A mode chosen by hand is heeded over the system's.
  await page.evaluate(() => {
    delete document.documentElement.dataset.scheme;
    document.documentElement.dataset.mode = "light";
  });
  expect((await read())[0]).toBe("blur(14px) saturate(1.8) contrast(0.6) brightness(1.2)");
});

test("is whole where less transparency is asked for", async ({ page }) => {
  await flat(page);
  const session = await page.context().newCDPSession(page);
  const ground_ = () => footer(page).evaluate((element) => [getComputedStyle(element).backdropFilter, getComputedStyle(element).backgroundColor]);
  expect((await ground_())[0]).toBe("blur(14px) saturate(1.8) contrast(0.6) brightness(1.2)");
  await session.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  const [filter, background] = await ground_();
  expect(filter).toBe("none");
  // Nothing of what is behind comes through.
  expect(background).not.toMatch(/\/ 0\.\d+\)|rgba\([^)]*, 0(\.\d+)?\)|transparent/);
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
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  // At the end of the page nothing is left under it.
  const covered = await page.locator(".themes li:not([data-out]) a").evaluateAll(
    (links, own) =>
      links.filter((link) => {
        const box = link.getBoundingClientRect();
        return box.right > own.x && box.left < own.x + own.width && box.bottom > own.y && box.top < own.y + own.height;
      }).length,
    own,
  );
  expect(covered).toBe(0);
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
