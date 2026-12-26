// The ground of the navbar and the dock is one piece, from end to end, at every pixel ratio
// (DESIGN.md, Navbar). A layer a pixel wide, stretched to make it, is drawn one screen pixel
// wide at a ratio of 1.25 and so reaches only four fifths of its way: the PO's Windows at
// 125%. The browser is started at each ratio, as a screen would be, and the pixels are read.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const RATIOS = [1, 1.25, 1.5, 1.75, 2, 3];

// The ratio is that of the browser's own screen: an emulated one scales the finished layers,
// where a layer a pixel wide stays whole.
// Each browser here sets its own window, so the sizes of the projects say nothing.
test.beforeEach(({}, info) => test.skip(info.project.name !== "laptop", "the same at every size: it is the screen that differs"));

/** A ground no theme and no mode gives, so that what is seen of it is the ground alone. */
const MARKED = ":root { --color-raised: rgb(255 0 255) !important; }";

/**
 * Says where the ground is missing along a line 4 px inside the top of a bar, above its
 * controls, from one rounded end to the other, and at both of its ends in the middle.
 */
async function holes(page: Page, ratio: number, box: { x: number; y: number; width: number; height: number }) {
  const png = await page.screenshot({ scale: "device" });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ground = (x: number, y: number) => {
    const at = (Math.floor(y * ratio) * info.width + Math.floor(x * ratio)) * info.channels;
    return data[at] > 200 && data[at + 1] < 60 && data[at + 2] > 200;
  };
  const radius = box.height / 2;
  const top = box.y + 4;
  // Where the rounded end has left the line to the inside of the bar.
  const inset = radius - Math.sqrt(radius ** 2 - (radius - 4) ** 2) + 1;
  const missing: number[] = [];
  for (let x = box.x + inset; x < box.x + box.width - inset; x += 2) if (!ground(x, top)) missing.push(Math.round(x));
  const middle = box.y + radius;
  return { missing: missing.length, first: missing[0], left: ground(box.x + 2, middle), right: ground(box.x + box.width - 3, middle) };
}

const WHOLE = { missing: 0, first: undefined, left: true, right: true };

for (const ratio of RATIOS)
  test(`reaches both ends of the navbar and of the dock at a pixel ratio of ${ratio}`, async ({ playwright, baseURL }) => {
    test.setTimeout(90_000);
    const browser = await playwright.chromium.launch({ args: [`--force-device-scale-factor=${ratio}`, "--window-size=1536,695"] });
    // The project's own emulation is laid over every context: the ratio must be the screen's.
    const page = await browser.newPage({ viewport: null, deviceScaleFactor: undefined, baseURL, colorScheme: "dark" });
    const open = async (address: string) => {
      await page.goto(address);
      await page.addStyleTag({ content: MARKED });
      await page.evaluate(() => document.fonts.ready);
    };
    /** What moves in the bar has come to rest. */
    const rested = (selector: string) =>
      expect.poll(() => page.locator(selector).evaluate((element) => (element.hasAttribute("data-moving") ? 1 : 0) + element.getAnimations({ subtree: true }).filter((one) => one.playState !== "finished").length), { timeout: 30_000 }).toBe(0);

    await open("/");
    expect(await page.evaluate(() => devicePixelRatio)).toBe(ratio);
    const bar = page.locator(".navbar");
    await expect(bar).toHaveAttribute("data-open", "true", { timeout: 30_000 });
    await page.mouse.move(768, 40);
    await rested(".navbar");
    expect(await holes(page, ratio, (await page.locator(".nav-full").boundingBox())!), "the open navbar").toEqual(WHOLE);
    await page.mouse.move(768, 500);
    await expect(bar).toHaveAttribute("data-open", "false", { timeout: 30_000 });
    await rested(".navbar");
    expect(await holes(page, ratio, (await page.locator(".nav-small").boundingBox())!), "the small navbar").toEqual(WHOLE);

    await open("/themes/fixture");
    const dock = page.locator(".dock");
    await expect(dock).toHaveAttribute("data-placed", "", { timeout: 30_000 });
    await expect(page.getByTestId("cover")).toBeHidden({ timeout: 60_000 });
    await rested(".dock");
    expect(await holes(page, ratio, (await dock.boundingBox())!), "the dock").toEqual(WHOLE);
    await browser.close();
  });
