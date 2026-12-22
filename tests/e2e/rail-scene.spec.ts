// The rail scene (docs/ARCHITECTURE.md): metal and cloth in WebGL over the drawn rail,
// brought at the visitor's first movement. The test machines draw WebGL in software, which
// the gallery rightly leaves alone, so most of these say the machine has a graphics card.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { themes } from "../../src/themes";

const [first] = themes;
const canvas = (page: Page) => page.locator("canvas.rail-scene");
const gallery = (page: Page) => page.locator(".gallery");
const list = (page: Page) => page.getByRole("list", { name: "Themes" });
const link = (page: Page) => list(page).getByRole("link", { name: new RegExp(`^${first.name} `) });

// Drawing in software, a first frame can take seconds, and every frame after it a while.
const patient = expect.configure({ timeout: 45_000 });
test.beforeEach(() => test.slow());

/**
 * The browser says it draws with a graphics card, and its frames are stamped as far apart
 * as given, which is all the scene's judge of the frame rate reads.
 */
function asGraphicsCard(page: Page, apart = 16) {
  return page.addInitScript((apart) => {
    const UNMASKED_RENDERER_WEBGL = 0x9246;
    const ask = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name) {
      return name === UNMASKED_RENDERER_WEBGL ? "A graphics card" : ask.call(this, name);
    };
    // Without smoothed edges, which software is slowest at and no test here looks for.
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
      return context.call(this, kind, kind.startsWith("webgl") ? { ...options, antialias: false } : options);
    } as typeof context;
    let now = 0;
    let real = -1;
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) =>
      next((stamp) => {
        if (stamp !== real) [real, now] = [stamp, now + apart];
        run(now);
      });
    // Counted, to know whether the scene is drawing.
    const counted = window as unknown as { draws: number };
    counted.draws = 0;
    for (const call of ["drawElements", "drawElementsInstanced", "drawArrays"] as const) {
      const draw = WebGL2RenderingContext.prototype[call] as (...args: number[]) => void;
      Object.assign(WebGL2RenderingContext.prototype, {
        [call](this: WebGL2RenderingContext, ...args: number[]) {
          counted.draws++;
          draw.apply(this, args);
        },
      });
    }
  }, apart);
}

async function open(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

/** A first movement that moves nothing: a key the gallery does not listen for. */
const stir = (page: Page) => page.keyboard.press("Shift");

async function brought(page: Page) {
  await stir(page);
  await patient(gallery(page)).toHaveAttribute("data-scene", "on");
}

/**
 * Watches for the canvas as it happens: one that came and gave way again leaves nothing to
 * find. Returns whether it has come.
 */
async function watching(page: Page) {
  await page.evaluate(() => {
    const seen = window as unknown as { came?: boolean };
    seen.came = false;
    new MutationObserver(() => (seen.came ||= !!document.querySelector("canvas.rail-scene"))).observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
  return () => page.evaluate(() => !!(window as unknown as { came?: boolean }).came);
}

/** Waits past a frame or two in which the scene would have come, had it been coming. */
const notComing = async (page: Page) => {
  const came = await watching(page);
  await stir(page);
  await page.waitForTimeout(1500);
  expect(await came()).toBe(false);
  await expect(page.locator(".rail-line")).toHaveCSS("opacity", "1");
};

/** Waits until the scene has stopped drawing. */
const settled = (page: Page) =>
  patient
    .poll(async () => {
      const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
      const before = await draws();
      await page.waitForTimeout(600);
      return (await draws()) - before;
    })
    .toBe(0);

test.describe("when the scene comes", () => {
  test("is fetched at the first movement and no sooner, and leaves the panels as links", async ({ page }) => {
    await asGraphicsCard(page);
    const scripts: string[] = [];
    page.on("request", (request) => request.resourceType() === "script" && scripts.push(request.url()));
    await open(page);
    await page.waitForTimeout(500);
    await expect(canvas(page)).toHaveCount(0);
    const before = scripts.length;

    await brought(page);
    expect(scripts.length).toBeGreaterThan(before);
    await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
    await expect(canvas(page)).toHaveCSS("pointer-events", "none");
    await expect(link(page)).toHaveAttribute("href", `/themes/${first.slug}`);
    await expect(link(page)).toHaveAccessibleName(new RegExp(first.name));
  });

  test("never comes under reduced motion", async ({ page }) => {
    await asGraphicsCard(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await notComing(page);
  });

  test("never comes to a device that saves data", async ({ page }) => {
    await asGraphicsCard(page);
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
    await open(page);
    await notComing(page);
  });

  test("never comes over a visitor's own colours", async ({ page }) => {
    await asGraphicsCard(page);
    await page.emulateMedia({ forcedColors: "active" });
    await open(page);
    await notComing(page);
  });

  test("never comes without WebGL", async ({ page }) => {
    await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind.startsWith("webgl") ? null : context.apply(this, [kind, ...rest] as Parameters<typeof context>);
      } as typeof context;
    });
    await open(page);
    await notComing(page);
  });

  test("never comes to a browser that draws WebGL without a graphics card", async ({ page }) => {
    await open(page);
    await notComing(page);
  });
});

test.describe("while it is there", () => {
  test.beforeEach(async ({ page }) => {
    await asGraphicsCard(page);
    await open(page);
  });

  test("stops drawing when nothing moves", async ({ page }) => {
    await brought(page);
    // The rail breathes until it is touched, and its cloth with it.
    await page.keyboard.press("ArrowRight");
    await settled(page);
  });

  test("stops drawing once the rail is scrolled out of sight", async ({ page }) => {
    await brought(page);
    // Untouched, the rail is still breathing.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await settled(page);
  });

  test("puts each cloth where its panel is", async ({ page }) => {
    await brought(page);
    // The end of the rail, where a theme still to come hangs on a screen of any width.
    await link(page).focus();
    await page.keyboard.press("End");
    // Without the stitch that shows where the keyboard is, which is drawn around the cloth.
    await page.locator(":focus").blur();
    await settled(page);
    // A cloth that leads nowhere is bare calico: its edges are easy to find.
    const boxes = await page.locator(".hung .cloth-plain").evaluateAll((cloths) =>
      cloths.map((cloth) => cloth.getBoundingClientRect().toJSON() as DOMRect),
    );
    const cloth = boxes.findLast((box) => box.left > 16 && box.left < page.viewportSize()!.width - 16)!;
    // A row of pixels across the left edge, below the hanger and above the stitched outline.
    const clip = { x: Math.round(cloth.left) - 8, y: Math.round(cloth.top + cloth.height * 0.5), width: 16, height: 1 };
    const row = await sharp(await page.screenshot({ clip, scale: "css" })).removeAlpha().raw().toBuffer();
    const at = (i: number) => [...row.subarray(i * 3, i * 3 + 3)];
    const apart = (a: number[], b: number[]) => Math.max(...a.map((channel, i) => Math.abs(channel - b[i])));
    // The row starts on the wall behind; where it stops being wall is the cloth's edge,
    // and that is the panel's.
    const edge = Array.from({ length: 16 }, (_, i) => apart(at(i), at(0))).findIndex((change) => change > 6);
    expect(Math.abs(edge - 8)).toBeLessThanOrEqual(2);
  });

  test("leaves the drawing to be printed", async ({ page }) => {
    await brought(page);
    await page.emulateMedia({ media: "print" });
    await expect(canvas(page)).toBeHidden();
    await expect(page.locator(".rail-line")).toHaveCSS("opacity", "1");
    await expect(page.locator(".hung .cloth > p").first()).toHaveCSS("opacity", "1");
  });

  test("gives the drawing back when the graphics are lost, and returns with them", async ({ page }) => {
    await brought(page);
    await page.evaluate(() => {
      const context = document.querySelector<HTMLCanvasElement>("canvas.rail-scene")!.getContext("webgl2")!;
      const loser = context.getExtension("WEBGL_lose_context")!;
      Object.assign(window, { loser });
      loser.loseContext();
    });
    await patient(gallery(page)).not.toHaveAttribute("data-scene", "on");
    await expect(page.locator(".rail-line")).toHaveCSS("opacity", "1");
    await page.evaluate(() => (window as unknown as { loser: WEBGL_lose_context }).loser.restoreContext());
    await patient(gallery(page)).toHaveAttribute("data-scene", "on");
  });

  test("keeps the gallery working, and is there on the way back without being asked", async ({ page }) => {
    await brought(page);
    await link(page).click({ force: true });
    await patient(page).toHaveURL(`/themes/${first.slug}`);
    await page.getByRole("link", { name: "Back to the rail" }).click();
    await patient(page).toHaveURL("/");
    await patient(gallery(page)).toHaveAttribute("data-scene", "on");
    await expect(canvas(page)).toHaveCount(1);
    await page.getByRole("button", { name: "Pick for me" }).click();
    await patient(list(page).locator("[data-picked]").getByRole("link")).toBeFocused();
  });

  test("hangs the wall too, without making the page longer", async ({ page }) => {
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    await page.getByRole("button", { name: "Wall" }).click();
    await page.waitForTimeout(1500);
    const before = await height();
    await brought(page);
    for (const top of [600, 1400, 200]) {
      await page.evaluate((top) => window.scrollTo(0, top), top);
      await page.waitForTimeout(800);
      const covers = await canvas(page).evaluate((element) => {
        const box = element.getBoundingClientRect();
        const around = element.parentElement!.getBoundingClientRect();
        // Wherever the gallery is in the window, the canvas is there too.
        return box.top <= Math.max(around.top, 0) + 1 && box.bottom >= Math.min(around.bottom, window.innerHeight) - 1;
      });
      expect(covers, `covers the window at ${top}`).toBe(true);
      expect(await height()).toBe(before);
    }
  });
});

test.describe("on a device that cannot keep up", () => {
  test("gives way to the drawing after two slow seconds, for the rest of the visit", async ({ page }) => {
    await asGraphicsCard(page, 100);
    await open(page);
    const came = await watching(page);
    // Untouched, the rail breathes, so the scene has frames to be judged by.
    await stir(page);
    await patient.poll(came).toBe(true);
    await patient(canvas(page)).toHaveCount(0);
    await expect(gallery(page)).not.toHaveAttribute("data-scene", "on");
    await expect(page.locator(".rail-line")).toHaveCSS("opacity", "1");
    await notComing(page);
  });
});
