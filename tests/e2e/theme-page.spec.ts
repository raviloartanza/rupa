// The page of a theme and its dock (PRD, FR-12 to FR-22), driven on the fixture.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { hexToOklch } from "../../src/engine/colour";
import { designDocument } from "../../src/engine/document";
import { prompt } from "../../src/engine/prompt";
import { resolve } from "../../src/engine/resolve";
import type { Look, Pattern } from "../../src/engine/types";
import { themes } from "../../src/themes";
import { theme } from "../fixtures/theme/theme";

const address = "/themes/fixture";
const plain: Look = { palette: "chalk", pair: "plain" };

const inside = (page: Page) => page.frameLocator("iframe");
/** A token as the theme has it now. */
const token = (page: Page, name: string) => inside(page).locator("html").evaluate((root, name) => getComputedStyle(root).getPropertyValue(`--${name}`).trim(), name);
const scheme = (page: Page) => expect.poll(() => token(page, "scheme"));
/** The theme is up: the cover over its frame is gone. */
const up = async (page: Page) => {
  await expect(inside(page).locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await expect(page.getByTestId("cover")).toBeHidden({ timeout: 10_000 });
};
const open = async (page: Page, search = "") => {
  await page.goto(address + search);
  await up(page);
};
const phone = (page: Page) => page.viewportSize()!.width < 600;

const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
/** On a phone the palettes and the pairs are behind a button of the dock. */
async function choosePalette(page: Page, name: string) {
  if (phone(page)) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name, exact: true }).check();
  if (phone(page)) await page.keyboard.press("Escape");
}
async function choosePair(page: Page, name: string) {
  await dock(page).getByRole("button", { name: /^Type/ }).click();
  await page.getByRole("radio", { name: `${name}, ` }).check();
  await page.keyboard.press("Escape");
}
/** What a phone keeps behind "More". */
async function control(page: Page, role: "button", name: string) {
  const direct = dock(page).getByRole(role, { name, exact: true });
  if (await direct.isVisible()) return direct;
  await dock(page).getByRole("button", { name: "More" }).click();
  return page.getByRole(role, { name, exact: true });
}

const pattern = (page: Page) => page.evaluate(async () => (await fetch("/patterns/fixture.json")).json() as Promise<Pattern>);

test("shows the theme filling the window with its dock, asks no other party, and logs no error", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await expect(page).toHaveTitle("Fixture | Rupa");
  await expect(page.getByRole("heading", { level: 1, name: "Fixture" })).toBeAttached();
  await expect(page.locator("iframe")).toHaveAttribute("title", `Fixture, ${phone(page) ? "mobile" : "desktop"} view`);
  const box = (await page.locator("iframe").boundingBox())!;
  expect([box.x, box.y, box.width, box.height]).toEqual([0, 0, page.viewportSize()!.width, page.viewportSize()!.height]);
  await expect(dock(page)).toBeVisible();
  await expect(dock(page).getByRole("link", { name: "Back to the gallery" })).toBeVisible();
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible();
  expect(requests.filter((url) => !url.startsWith(baseURL!) && !/^(data|blob):/.test(url))).toEqual([]);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("keeps every control of the dock large enough to touch, and inside the window", async ({ page }) => {
  await open(page);
  const controls = dock(page).locator("a:visible, button:visible, label:visible");
  const boxes = await controls.evaluateAll((elements) => elements.map((element) => ({ name: element.textContent || element.getAttribute("aria-label"), ...element.getBoundingClientRect().toJSON() })));
  expect(boxes.length).toBeGreaterThanOrEqual(4);
  const { width, height } = page.viewportSize()!;
  for (const box of boxes) {
    expect(Math.min(box.width, box.height), JSON.stringify(box)).toBeGreaterThanOrEqual(44);
    expect(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, JSON.stringify(box)).toBe(true);
  }
  // No control lies on another.
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      expect(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, `${a.name} over ${b.name}`).toBe(true);
    }
  }
});

test("wears a chosen palette and pair at once, keeps them, and writes them to the address", async ({ page }) => {
  await open(page);
  let loads = 0;
  page.on("framenavigated", (frame) => frame !== page.mainFrame() && loads++);
  await choosePalette(page, "Night");
  await scheme(page).toBe("dark");
  await choosePair(page, "Journal");
  await expect.poll(() => token(page, "font-display")).toContain("Playfair Display");
  await expect(page).toHaveURL(/\?palette=night&pair=journal$/);
  expect(loads, "the theme is not loaded again").toBe(0);

  // Without the address the browser still remembers; with one, the address decides.
  await open(page);
  await scheme(page).toBe("dark");
  await expect(page).toHaveURL(/\?palette=night&pair=journal$/);
  await open(page, "?palette=sand");
  await scheme(page).toBe("light");
  expect(await token(page, "font-display")).toContain("Instrument Sans");

  // One press returns to the default look.
  await (await control(page, "button", "Default look")).click();
  await expect(page).toHaveURL(address);
  expect(await page.evaluate(() => localStorage.getItem("rupa.look.fixture"))).toBeNull();
});

test("makes a palette from a colour of the visitor's own", async ({ page }) => {
  await open(page);
  if (phone(page)) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("button", { name: "Your own colour" }).click();
  const hex = page.getByRole("textbox", { name: "Hex" });
  await hex.fill("#d9480f");
  await hex.press("Enter");
  await expect(page).toHaveURL(/\?own=d9480f$/);
  const accent = resolve(theme, { palette: { own: [0, 0, 0] }, pair: "plain" })["color-accent"];
  await expect.poll(() => token(page, "color-accent")).not.toBe(accent);

  await hex.fill("nonsense");
  await hex.press("Enter");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\?own=d9480f$/);

  // The field answers the arrow keys.
  const field = page.getByRole("slider", { name: "Lightness and strength" });
  await field.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  await expect(page).not.toHaveURL(/\?own=d9480f$/);
  await expect(page).toHaveURL(/\?own=[0-9a-f]{6}$/);
  const hue = page.getByRole("slider", { name: "Hue" });
  const before = page.url();
  await hue.focus();
  await page.keyboard.press("End");
  await expect.poll(() => page.url()).not.toBe(before);
});

test("copies the prompt of the look on screen, and says what to do next", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test read the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "?palette=night&pair=buoy");
  await dock(page).getByRole("button", { name: "Copy prompt" }).click();
  await expect(page.getByRole("status")).toContainText("Prompt copied. Paste it into your coding agent.");
  await expect(dock(page).getByRole("button", { name: "Copied" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(prompt(await pattern(page), resolve(theme, { palette: "night", pair: "buoy" })));
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible({ timeout: 8000 });
});

test("shows the prompt selected where the clipboard is refused", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refused")) } }));
  await open(page);
  await dock(page).getByRole("button", { name: "Copy prompt" }).click();
  const sheet = page.getByRole("dialog", { name: "Copy it by hand" });
  await expect(sheet).toContainText("Your browser would not let us copy. The text is selected: copy it.");
  const text = sheet.getByRole("textbox");
  await expect(text).toBeFocused();
  const selected = await text.evaluate((area: HTMLTextAreaElement) => area.value.slice(area.selectionStart, area.selectionEnd));
  expect(selected).toBe(prompt(await pattern(page), resolve(theme, plain)));
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(address);
});

test("gives the design document as a file, and the address of the look", async ({ page, context, browserName }) => {
  await open(page, "?palette=sage");
  const download = page.waitForEvent("download");
  await (await control(page, "button", "Download DESIGN.md")).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("DESIGN.md");
  expect(readFileSync(await file.path(), "utf8")).toBe(designDocument(await pattern(page), resolve(theme, { palette: "sage", pair: "plain" })));

  if (browserName !== "chromium") return;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await (await control(page, "button", "Copy link")).click();
  await expect(page.getByRole("status")).toContainText("Link copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(`${address}?palette=sage`, page.url()).href);
});

// Painted a pixel at a time, which was long on a phone: not while nothing shows it.
test("paints the field of the own colour when its menu opens, and again for another hue", async ({ page }) => {
  await open(page);
  /** One pixel of the field, as red, green, blue, and how much it covers. */
  const pixel = (x: number, y: number) =>
    page.evaluate(([x, y]) => [...document.querySelector<HTMLCanvasElement>(".own-field canvas")!.getContext("2d")!.getImageData(x, y, 1, 1).data], [x, y]);
  expect(await pixel(47, 0)).toEqual([0, 0, 0, 0]);
  if (phone(page)) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("button", { name: "Your own colour" }).click();
  // The top left is nearly white and without colour; the other corner is painted through.
  const [red, green, blue, covers] = await pixel(0, 0);
  expect([covers, red - green, green - blue]).toEqual([255, 0, 0]);
  expect(red).toBeGreaterThan(230);
  const before = await pixel(47, 15);
  await page.getByRole("slider", { name: "Hue" }).fill("200");
  await expect.poll(() => pixel(47, 15)).not.toEqual(before);
});

// Safari throws on the hundredth write of the address within a few seconds.
test("follows a drag over the own colour without writing the address at every move", async ({ page }) => {
  await page.addInitScript(() => {
    const write = history.replaceState.bind(history);
    const counted = window as unknown as { writes: number };
    counted.writes = 0;
    history.replaceState = (...args) => {
      counted.writes++;
      write(...args);
    };
  });
  await open(page);
  if (phone(page)) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("button", { name: "Your own colour" }).click();
  const field = page.getByRole("slider", { name: "Lightness and strength" });
  // The menu slides into place: it is aimed at once it has stopped.
  await field.click({ trial: true });
  const box = (await field.boundingBox())!;
  const writes = () => page.evaluate(() => (window as unknown as { writes: number }).writes);
  const before = await writes();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 20, box.y + box.height - 20, { steps: 120 });
  await page.mouse.up();
  const hex = await page.getByRole("textbox", { name: "Hex" }).inputValue();
  // The address and the theme arrive at where the drag ended.
  await expect(page).toHaveURL(`${address}?own=${hex.slice(1)}`);
  await expect.poll(() => token(page, "color-accent")).toBe(resolve(theme, { palette: { own: hexToOklch(hex) }, pair: "plain" })["color-accent"]);
  // A write for the press, one for where it ended, and Next.js writes once after each.
  expect((await writes()) - before).toBeLessThan(20);
});

test("shows the desktop view and the mobile view, and on a phone the mobile view alone", async ({ page }) => {
  await open(page);
  const views = dock(page).getByRole("group", { name: "View" });
  if (phone(page)) return void (await expect(views).toBeHidden());
  await views.getByRole("radio", { name: "Mobile" }).check();
  await expect(page.locator("iframe")).toHaveAttribute("title", "Fixture, mobile view");
  const height = page.viewportSize()!.height;
  await expect.poll(async () => (await page.locator("iframe").boundingBox())!.width).toBe(390);
  const slab = (await page.locator("iframe").boundingBox())!;
  const bar = (await dock(page).boundingBox())!;
  expect(slab.height).toBeLessThanOrEqual(Math.min(844, height));
  expect(slab.y + slab.height).toBeLessThanOrEqual(bar.y);
  await views.getByRole("radio", { name: "Desktop" }).check();
  await expect.poll(async () => (await page.locator("iframe").boundingBox())!.width).toBe(page.viewportSize()!.width);
});

test("hides the dock to a button and brings it back, also with the key H from the theme", async ({ page }) => {
  await open(page);
  await (await control(page, "button", "Hide the dock")).click();
  const show = page.getByRole("button", { name: "Show the dock" });
  await expect(show).toBeVisible();
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeHidden();
  // It grows into place, so its size is asked for until it has arrived.
  await expect.poll(async () => Math.round((await show.boundingBox())!.width)).toBe(44);
  await show.click();
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible();

  await page.keyboard.press("h");
  await expect(show).toBeVisible();
  await inside(page).locator("h1").click();
  await page.keyboard.press("h");
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible();
});

test("goes back to the gallery with Escape, which first closes what is open", async ({ page }) => {
  await open(page);
  await dock(page).getByRole("button", { name: /^Type/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("radio", { name: /^Journal/ })).toBeHidden();
  await expect(page).toHaveURL(address);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
});

test("stops the theme's movement with Pause, and starts it again", async ({ page }) => {
  await open(page);
  await (await control(page, "button", "Pause")).click();
  await expect(inside(page).locator("html")).toHaveAttribute("data-paused", "");
  await (await control(page, "button", "Play")).click();
  await expect(inside(page).locator("html")).not.toHaveAttribute("data-paused", /.*/);
});

// Over every theme: each one leaves room for the dock at the end of its page.
for (const each of [theme, ...themes]) {
  test(`leaves the end of ${each.name} clear of the dock`, async ({ page }) => {
    await page.goto(`/themes/${each.slug}`);
    await up(page);
    const bar = (await dock(page).boundingBox())!;
    const root = inside(page).locator("html");
    // The lowest thing there is to read or to press, at the page's end. A guide draws what is
    // out of sight only as it comes near, so the end is gone to again until it holds still.
    const lowest = () =>
      root.evaluate((root) => {
        root.ownerDocument.defaultView!.scrollTo({ top: root.scrollHeight, behavior: "instant" });
        return Math.max(
          ...[...root.querySelectorAll("body *")]
            .filter((element) => element.matches("a, button, input, select, textarea, img") || [...element.childNodes].some((child) => child.nodeType === 3 && child.textContent!.trim()))
            .filter((element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
            .map((element) => element.getBoundingClientRect().bottom),
        );
      });
    await expect.poll(lowest).toBeLessThanOrEqual(bar.y);
  });
}

test("has nothing serious for axe to find, at rest and with a menu open", async ({ page }) => {
  await open(page);
  const serious = async () => {
    const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
    return violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(" ")}`);
  };
  expect(await serious()).toEqual([]);
  await dock(page).getByRole("button", { name: /^Type/ }).click();
  // Read once it is whole: the menu grows out of its control from the next frame on, and the
  // names come in with their typefaces.
  await page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));
  await expect(page.locator("#pairs")).toHaveCSS("opacity", "1");
  await expect(page.locator("#pairs .pair-faces").last()).toHaveCSS("opacity", "1");
  expect(await serious()).toEqual([]);
});

test("reaches every control by keyboard, each with a ring around it", async ({ page }) => {
  await open(page);
  const reached = new Set<string>();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || !element.closest("[data-dock]")) return null;
      // A radio is worn by its label, which wears the ring.
      const worn = element.matches("input[type=radio]") ? element.closest("label")! : element;
      return { name: element.getAttribute("aria-label") ?? (element.textContent?.trim() || (element as HTMLInputElement).value), ring: getComputedStyle(worn).outlineStyle };
    });
    if (!at) continue;
    expect(at.ring, at.name).toBe("solid");
    reached.add(at.name);
  }
  expect([...reached]).toEqual(expect.arrayContaining(["Back to the gallery", "Copy prompt"]));
});

// A theme has many controls of its own: the page's come before all of them.
test("reaches the dock by keyboard before the theme", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  await expect(dock(page).getByRole("link", { name: "Back to the gallery" })).toBeFocused();
});

test("moves nothing by itself for a visitor who asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("video")).toHaveCount(0);
});

test("covers the theme with its still, and fetches no video, on a device that saves data", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const videos: string[] = [];
  page.on("request", (request) => request.url().endsWith(".mp4") && videos.push(request.url()));
  await open(page);
  expect(videos).toEqual([]);
});

test("has the not-found page for a theme there is not", async ({ page }) => {
  const answer = await page.goto("/themes/no-such-theme");
  expect(answer!.status()).toBe(404);
  await expect(page.getByText("This page does not exist.")).toBeVisible();
});

// The dock that came with the page was built for a wide window: a phone must not see it move.
test("moves nothing as the script takes the dock over", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = window as unknown as { shifted: number };
    seen.shifted = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number }[]) seen.shifted += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await open(page);
  // A browser may paint the page before all of it has arrived, which counts a little.
  expect(await page.evaluate(() => (window as unknown as { shifted: number }).shifted)).toBeLessThan(0.02);
});

// DESIGN.md, Accessibility: 320 px of width, and a large default text size.
test("keeps the phone's bar whole in a narrow window and with large text", async ({ page }) => {
  test.skip(!phone(page), "only a phone has the bar");
  /** The controls that stand outside the bar or the window. */
  const outside = () =>
    dock(page).evaluate((bar) => {
      const { left, right } = bar.getBoundingClientRect();
      return [...bar.querySelectorAll<HTMLElement>(".dock-row a, .dock-row button")]
        .filter((control) => control.checkVisibility({ visibilityProperty: true }))
        .filter((control) => {
          const box = control.getBoundingClientRect();
          return box.left < Math.max(0, left) || box.right > Math.min(window.innerWidth, right) || box.width < 44 || box.height < 44;
        })
        .map((control) => control.getAttribute("aria-label") ?? control.textContent);
    });
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  await expect.poll(outside).toEqual([]);

  const browser = await page.context().newCDPSession(page);
  await browser.send("Page.enable");
  await browser.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect.poll(outside).toEqual([]);
});

test.describe("before the script has run", () => {
  test.use({ javaScriptEnabled: false });

  // The page's largest words are the dock's: a slow phone must not wait for the script to see them.
  test("stands with its dock already there", async ({ page }) => {
    await page.goto(address);
    const copy = dock(page).getByRole("button", { name: "Copy prompt" });
    await expect(copy).toBeVisible();
    await expect(dock(page).getByRole("link", { name: "Back to the gallery" })).toBeVisible();
    const { width } = page.viewportSize()!;
    const box = (await copy.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await dock(page).evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  });
});

// PRD, FR-14: "Components" goes to the guide, and says when the visitor is in it.
/** How far the guide's head stands below the top of the frame's window. */
const guideTop = (page: Page) => inside(page).locator("#guide").evaluate((guide) => Math.round(guide.getBoundingClientRect().top));
const components = (page: Page) => page.getByRole("button", { name: "Components" });

for (const slug of ["fixture", ...themes.map((each) => each.slug)]) {
  test(`goes from the dock to the guide of ${slug}, by the keyboard too, and marks it`, async ({ page }) => {
    await page.goto(`/themes/${slug}`);
    await up(page);
    const press = await control(page, "button", "Components");
    await expect(press).not.toHaveAttribute("aria-current");
    await press.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => guideTop(page)).toBeLessThan(4);
    await expect.poll(() => guideTop(page)).toBeGreaterThan(-4);
    if (phone(page)) await dock(page).getByRole("button", { name: "More" }).click();
    await expect(components(page)).toHaveAttribute("aria-current", "true");
    // The one that is current keeps its fill under the pointer, as a chosen view does.
    if (!phone(page)) {
      const filled = () => components(page).evaluate((button) => getComputedStyle(button).backgroundColor);
      await page.waitForTimeout(300);
      const fill = await filled();
      await components(page).hover();
      await page.waitForTimeout(300);
      expect(await filled()).toBe(fill);
    }
    // The keyboard goes on from the guide, not from the top of the theme.
    if (phone(page)) await page.keyboard.press("Escape");
    await inside(page).locator("html").evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    if (phone(page)) await dock(page).getByRole("button", { name: "More" }).click();
    await expect(components(page)).not.toHaveAttribute("aria-current");
  });
}

test("goes to the guide at once for a visitor who asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await (await control(page, "button", "Components")).click();
  // At once: no time to travel.
  await page.waitForTimeout(100);
  expect(Math.abs(await guideTop(page))).toBeLessThan(4);
  await page.keyboard.press("Tab");
  expect(await inside(page).locator("html").evaluate(() => !!document.activeElement?.closest("#guide"))).toBe(true);
});

// DESIGN.md, Accessibility: forced colours take away the fill and the shadow a choice is drawn
// with, so what is chosen keeps a border of the system's own.
test("keeps what is chosen in the dock visible when the system forces its colours", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the system's colours are the same at every size");
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await open(page);
  const border = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).borderTopWidth);
  // A palette is its colours: they are still painted.
  expect(await page.locator(".disc:not(.disc-own) > span").first().evaluate((disc) => getComputedStyle(disc).backgroundImage)).toContain("conic-gradient");
  expect(await border(".view:has(:checked)")).toBe("2px");
  expect(await border(".view:not(:has(:checked))")).toBe("0px");
  expect(await border(".disc:has(:checked)")).toBe("2px");
  expect(await border(".disc:not(.disc-own):not(:has(:checked))")).toBe("0px");
  await (await control(page, "button", "Components")).click();
  await expect(components(page)).toHaveAttribute("aria-current", "true");
  expect(await border("button[aria-current]")).toBe("2px");
  await dock(page).getByRole("button", { name: /^Type/ }).click();
  expect(await border(".pair:has(:checked)")).toBe("2px");
  expect(await border(".pair:not(:has(:checked))")).toBe("0px");
});
