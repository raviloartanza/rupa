// What Y2K Chrome does: drops of liquid metal are tapped or carried into the message and merge
// with it, the reflection follows the pointer, a highlight sweeps the metal, a shell is picked,
// and the order knows which.
import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { toldApart } from "./pixels";

const open = async (page: Page, query = "") => {
  await page.goto(`/frame/y2k-chrome/landing${query}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // The script arrives after the page: once it has drawn the pool, it is listening.
  await expect(page.locator("[data-pool]")).toHaveAttribute("data-liquid", "");
};

const calm = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
};

const drop = (page: Page, word: string) => page.locator(".pool").getByRole("button", { name: word, exact: true });
const necks = (page: Page) => page.locator('[data-liquid="necks"]').getAttribute("d");
const middle = async (part: Locator) => {
  const box = (await part.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("pours a drop into the message, and pulls it out again", async ({ page }) => {
  await calm(page);
  const message = page.locator(".core");
  await expect(message).toContainText("empty");
  await expect(page.getByRole("button", { name: "Send to Juno" })).toBeDisabled();
  await drop(page, "come out").click();
  await drop(page, "hi").click();
  await expect(drop(page, "hi")).toHaveAttribute("aria-pressed", "true");
  await expect(message).toContainText("come out, hi");
  await drop(page, "come out").click();
  await expect(message).not.toContainText("come out");
});

test("joins a poured drop to the message with a neck of metal", async ({ page }) => {
  await calm(page);
  await expect.poll(() => necks(page)).toBe("");
  const before = await middle(drop(page, "hi"));
  await drop(page, "hi").click();
  await expect.poll(() => necks(page)).toContain("C");
  // Under reduced motion it is there at once, and nothing is left running.
  expect(await middle(drop(page, "hi"))).not.toEqual(before);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("draws the neck however a drop comes to be pressed, not only by a press on it", async ({ page }) => {
  await calm(page);
  await drop(page, "hi").evaluate((element) => element.setAttribute("aria-pressed", "true"));
  await expect.poll(() => necks(page)).toContain("C");
});

test("pours a drop that is carried into the middle, and only then", async ({ page }) => {
  await calm(page);
  const part = drop(page, "5 min");
  await part.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const [from, to] = [await middle(part), await middle(page.locator(".core"))];
  // A short carry that stops well short of the middle changes nothing.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 12, from.y + 12, { steps: 3 });
  await page.mouse.up();
  await expect(part).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await expect(part).toHaveAttribute("aria-pressed", "true");
});

test("sends the message and says so", async ({ page }) => {
  await calm(page);
  await drop(page, "miss you").click();
  await page.getByRole("button", { name: "Send to Juno" }).click();
  await expect(page.locator(".sent")).toContainText("Sent to Juno");
});

test("pinches the message off the pool, lets it fly, and takes the next one", async ({ page }) => {
  await open(page);
  await drop(page, "hi").click();
  await page.getByRole("button", { name: "Send to Juno" }).click();
  const ball = page.locator("[data-flight]");
  await expect(ball).toHaveText("hi");
  // Nothing is left in the pool: the message and the drop are both free again.
  await expect(page.locator(".core")).toContainText("empty");
  await expect(drop(page, "hi")).toHaveAttribute("aria-pressed", "false");
  // Held a fifth of the way up, with the drop back in its place, a neck still ties the ball
  // to the pool; further off it has broken.
  const held = (at: number) =>
    ball.evaluate((element, at) => {
      for (const one of element.getAnimations()) {
        one.pause();
        one.currentTime = Number(one.effect!.getComputedTiming().duration) * at;
      }
    }, at);
  await held(0.2);
  await expect.poll(() => drop(page, "hi").evaluate((element) => element.getAnimations().length)).toBe(0);
  await expect.poll(() => necks(page)).toContain("C");
  await held(0.9);
  await expect.poll(() => necks(page)).toBe("");
  // Let go, it leaves the pool altogether, and the next message pours as the first did.
  await ball.evaluate((element) => element.getAnimations().forEach((one) => one.play()));
  await expect(ball).toHaveCount(0);
  await drop(page, "5 min").click();
  await expect(page.locator(".core")).toContainText("5 min");
});

test("without motion shows the sent message at rest above the pool", async ({ page }) => {
  await calm(page);
  await drop(page, "hi").click();
  await page.getByRole("button", { name: "Send to Juno" }).click();
  const ball = page.locator("[data-flight]");
  await expect(ball).toBeVisible();
  expect((await middle(ball)).y).toBeLessThan((await middle(page.locator(".core"))).y - 100);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await drop(page, "5 min").click();
  await expect(ball).toBeHidden();
});

test("stands the shells in a row that snaps, on a phone, with the next one at the edge", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await calm(page);
  const row = page.locator(".casings");
  expect(await row.evaluate((list) => getComputedStyle(list).scrollSnapType)).toContain("x");
  const [first, second, third] = await Promise.all([0, 1, 2].map(async (i) => (await page.locator(".casings li").nth(i).boundingBox())!));
  expect(second.y).toBeCloseTo(first.y, 0);
  expect(second.x).toBeLessThan(390 - 40);
  expect(second.x + second.width).toBeGreaterThan(390);
  expect(third.x).toBeGreaterThan(390);
  await page.locator(".casing").nth(2).click();
  await expect(page.locator(".casing").nth(2)).toHaveAttribute("aria-pressed", "true");
  expect(await row.evaluate((list) => list.scrollLeft)).toBeGreaterThan(100);
});

test("picks a shell, and the order knows which", async ({ page }) => {
  await calm(page);
  const shell = page.locator('[data-shell="tangerine"]');
  await shell.click();
  await expect(shell).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Shell", { exact: true })).toHaveValue("tangerine");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByRole("button", { name: "Pour mine" }).click();
  await expect(page.locator(".poured")).toContainText("Sam");
  await expect(page.locator(".poured")).toContainText("tangerine");
});

test("turns the reflection toward the pointer", async ({ page, isMobile }) => {
  test.skip(isMobile, "a finger does not hover");
  await open(page);
  const key = page.locator(".hero .button-primary");
  const at = () => key.evaluate((element) => Number(element.style.getPropertyValue("--mx") || "0.5"));
  const box = (await key.boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await expect.poll(at).toBeLessThan(0.2);
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await expect.poll(at).toBeGreaterThan(0.8);
});

test("sweeps a highlight across the metal when it is pointed at", async ({ page, isMobile }) => {
  test.skip(isMobile, "a finger does not hover");
  await open(page);
  const key = page.locator(".hero .button-primary");
  // The first sweep, at arrival, ends by itself.
  await expect(key).not.toHaveAttribute("data-sweeping", "");
  await key.hover();
  await expect(key).toHaveAttribute("data-sweeping", "");
  await expect(key).not.toHaveAttribute("data-sweeping", "");
});

for (const base of ["", "?base=midnight"]) {
  test(`tells a poured drop and a picked shell at 3:1 or more ${base || "by day"}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, base);
    for (const part of [page.locator(".drop").first(), page.locator(".casing").last()]) {
      expect(await toldApart(part, () => part.evaluate((element) => element.setAttribute("aria-pressed", "true")))).toBeGreaterThan(60);
    }
  });
}

test("does not widen the page", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

/**
 * The contrast of the lettering against the darkest pixel behind it, in the boxes of its
 * text. The dark band of the chrome through a label leaves about 6:1; clear of it, 10:1.
 */
async function behind(part: Locator): Promise<number> {
  await part.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const { boxes, ink } = await part.evaluate((element) => {
    const [range, walk] = [document.createRange(), document.createTreeWalker(element, NodeFilter.SHOW_TEXT)];
    const boxes: { x: number; y: number; width: number; height: number }[] = [];
    while (walk.nextNode()) {
      range.selectNodeContents(walk.currentNode);
      for (const { x, y, width, height } of range.getClientRects()) if (width > 1) boxes.push({ x, y, width, height });
    }
    const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!;
    pen.fillStyle = getComputedStyle(element).color;
    pen.fillRect(0, 0, 1, 1);
    element.setAttribute("data-bare", "");
    return { boxes, ink: Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3)) };
  });
  const luminance = ([r, g, b]: number[]) => {
    const linear = (value: number) => (value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  };
  let darkest = 1;
  for (const clip of boxes) {
    const { data } = await sharp(await part.page().screenshot({ clip, scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 3) darkest = Math.min(darkest, luminance([data[i], data[i + 1], data[i + 2]]));
  }
  await part.evaluate((element) => element.removeAttribute("data-bare"));
  return (darkest + 0.05) / (luminance(ink) + 0.05);
}

/** Every label that lies on metal and can be seen, with the worst contrast behind it. */
async function onMetal(page: Page, selectors: string[]): Promise<string[]> {
  await page.addStyleTag({ content: "[data-bare], [data-bare] * { color: transparent !important; text-decoration-color: transparent !important; transition: none !important }" });
  const struck: string[] = [];
  for (const selector of selectors) {
    for (const part of await page.locator(selector).filter({ visible: true }).all()) {
      const contrast = await behind(part);
      if (contrast < 8) struck.push(`${selector} "${(await part.innerText()).replace(/\s+/g, " ")}" ${contrast.toFixed(1)}`);
    }
  }
  return struck;
}

// The default, the darkest metal, and an accent as dark as a visitor could pick.
for (const query of ["", "?base=gunmetal", "?base=midnight&accent=1a0d66"]) {
  test(`keeps the dark of the metal clear of every label ${query || "by day"}`, async ({ page }) => {
    test.slow();
    await calm(page);
    await page.goto(`/frame/y2k-chrome/landing${query}`);
    await expect(page.locator("[data-pool]")).toHaveAttribute("data-liquid", "");
    const landing = [".dock .brand", ".dock .link", ".button-primary", ".core", ".drop", ".puddle p", ".puddle .link"];
    await drop(page, "hi").click();
    expect(await onMetal(page, landing)).toEqual([]);

    await page.goto(`/frame/y2k-chrome/app${query}`);
    await page.waitForLoadState("networkidle");
    expect(await onMetal(page, [".app-name", ".app-link:not([aria-current])", ".note-foot", ".app-user > :not(.avatar)", ".app-header .button-primary"])).toEqual([]);
    await page.getByRole("button", { name: "New order" }).click();
    expect(await onMetal(page, ["dialog .button-primary"])).toEqual([]);
    await page.getByLabel("Customer").fill("Gull & Anchor");
    await page.locator("dialog .button-primary").click();
    expect(await onMetal(page, [".toast-text", ".toast-close"])).toEqual([]);
  });
}

test("keeps the letters clear while the highlight sweeps", async ({ page }) => {
  test.slow();
  await open(page);
  const keys = page.locator(".button-primary:not(:disabled)").filter({ visible: true });
  for (const key of await keys.all()) {
    await key.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    /** How many pixels of the key are as dark as its lettering, with the sweep frozen there. */
    const letters = async (at: number) => {
      await key.evaluate((element, at) => {
        element.toggleAttribute("data-sweeping", at >= 0);
        for (const one of element.getAnimations({ subtree: true })) {
          if ((one as CSSAnimation).animationName !== "sweep") continue;
          one.pause();
          one.currentTime = Number(one.effect!.getComputedTiming().duration) * at;
        }
      }, at);
      const pixels = await sharp(await key.screenshot({ animations: "allow" })).greyscale().raw().toBuffer();
      return pixels.filter((value) => value < 80).length;
    };
    const resting = await letters(-1);
    // The highlight may only lighten the metal under the letters, never cover them.
    for (const at of [0.08, 0.16, 0.24, 0.32, 0.4]) expect(await letters(at), `${await key.innerText()} at ${at}`).toBeGreaterThan(resting * 0.95);
  }
});
