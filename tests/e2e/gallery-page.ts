// What the tests of the gallery share. The builds they run on hold the fixture's samples
// (tests/fixtures/samples), which fill the gallery as fifteen themes would.
import { expect, type Page } from "@playwright/test";
import type { CanvasReport } from "../../src/canvas/types";
import { themes } from "../../src/themes";
import samples from "../fixtures/samples/samples.json" with { type: "json" };

export const SENTENCE = "Pick a look. Your agent builds it.";
/** Every theme the gallery of such a build shows. */
export const COUNT = themes.length + samples.length;
/** The one before the first: the last theme, or where there is none yet the last sample. */
export const LAST = themes.at(-1)?.slug ?? samples.at(-1)!.slug;
/** What a filter on Finance leaves, in the order the gallery gathers it. */
export const FINANCE = [...samples, ...themes].filter((one) => (one.kinds as readonly string[]).includes("finance")).map((one) => one.slug);
export const SLOW = { timeout: 30_000 };

/** What went wrong on the page, from here on. */
export function collect(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  return errors;
}

type Opening = {
  address?: string;
  /** What the browser holds before the first visit of the test. */
  storage?: Record<string, string>;
  /** The judge of the frame rate, which software WebGL would not satisfy. */
  governor?: boolean;
};

/**
 * Opens the gallery as a browser with a graphics card, where the canvas runs: these
 * browsers draw WebGL in software, where it does not start by itself. A visit that is not
 * the first, unless the test says so.
 */
export async function openCanvas(page: Page, { address = "/", storage = { "rupa.seen": "1" }, governor = false }: Opening = {}) {
  const errors = collect(page);
  await page.addInitScript(
    ({ storage, governor }) => {
      window.__rupaGraphicsCard = true;
      if (!governor) window.__rupaGovernor = false;
      if (sessionStorage.getItem("test.stored")) return;
      sessionStorage.setItem("test.stored", "1");
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value as string);
    },
    { storage, governor },
  );
  await page.goto(address);
  // The gallery has handed the screen to it: keys and presses are the canvas's from here.
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  return errors;
}

export const report = (page: Page): Promise<CanvasReport> => page.evaluate(() => window.__rupaCanvas!.inspect());

/** The theme in front, once there is a canvas to ask. */
export const front = (page: Page) => expect.poll(() => page.evaluate(() => window.__rupaCanvas?.inspect().front ?? null), SLOW);

export const still = (page: Page) => expect.poll(async () => (await report(page)).moving, SLOW).toBe(false);

/** The box on screen of the panel in front. */
export async function frontBox(page: Page) {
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

/** Opens the navbar as a visitor on this device would: a pointer comes near, or a tap. */
export async function openBar(page: Page) {
  const { width } = page.viewportSize()!;
  const bar = page.locator(".navbar");
  await expect(bar).toHaveAttribute("data-open", /true|false/, SLOW);
  if (width >= 1024) {
    await page.mouse.move(width / 2 + 1, 40);
    await page.mouse.move(width / 2, 40);
  } else if ((await bar.getAttribute("data-open")) !== "true") await page.locator(".nav-small").tap();
  await expect(bar).toHaveAttribute("data-open", "true");
  // The bar says it is open before it has its size: on a tablet and a phone it grows out of
  // a capsule, and every control moves with it. A forced press does not wait for that, and
  // lands where a control was.
  const moving = () =>
    bar.evaluate((element) => (element.hasAttribute("data-moving") ? 1 : 0) + element.getAnimations({ subtree: true }).filter((animation) => animation.playState !== "finished").length);
  await expect.poll(moving, SLOW).toBe(0);
}

/** The links of the themes that are shown, in the order of the gallery. */
export const panels = (page: Page) => page.getByRole("list", { name: "Themes" }).getByRole("link");

/** A theme's page is up: its frame is there, no dark is over it, and no still covers it. */
export async function up(page: Page, timeout = SLOW.timeout) {
  await expect(page.locator(".carrier[data-up]")).toBeAttached({ timeout });
  await expect(page.locator(".carrier iframe")).toHaveCSS("opacity", "1", { timeout });
  await expect(page.locator(".veil")).toBeHidden({ timeout });
  await expect(page.locator(".carrier-still:not([data-gone])")).toHaveCount(0, { timeout });
}
