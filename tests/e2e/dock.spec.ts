// The dock of a theme's page (DESIGN.md, Theme page; PRD, FR-14 and FR-21): one body, open
// and closed, on every size of window. Driven on the fixture.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { up as uncovered } from "./gallery-page";

const address = "/themes/fixture";

const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
const show = (page: Page) => page.getByRole("button", { name: "Open the dock" });
const laptop = (page: Page) => page.viewportSize()!.width >= 1280;

const up = async (page: Page) => {
  await expect(page.frameLocator("iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await uncovered(page, 10_000);
};
const open = async (page: Page, search = "") => {
  await page.goto(address + search);
  await up(page);
};
/** The dock has its shape and holds still. */
const still = (page: Page) => expect(page.locator(".dock[data-placed]:not([data-moving])")).toBeAttached();

/** The open dock's controls that are seen, and the ones among them that are not whole: under
    44 px, or outside the ground or the window. An upright phone's eight icons stand in one row,
    where a finger has 36 px of width at 320 and 40 from 360. */
const controls = (page: Page) =>
  page.evaluate(() => {
    const ground = document.querySelector(".dock .capsule")!.getBoundingClientRect();
    const seen = [...document.querySelectorAll<HTMLElement>(".dock-row :is(a, button, label)")].filter((element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    const named = (element: HTMLElement) => element.getAttribute("aria-label") ?? element.querySelector("input")?.getAttribute("aria-label") ?? element.textContent!.trim();
    const narrowest = window.innerWidth >= 600 || window.innerHeight < 501 ? 44 : window.innerWidth >= 360 ? 40 : 36;
    const middles = seen.map((element) => element.getBoundingClientRect()).map((box) => box.top + box.height / 2);
    return {
      rows: middles.sort((a, b) => a - b).filter((middle, i) => i === 0 || middle - middles[i - 1] > 8).length,
      astray: seen
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return (
            box.width < narrowest - 0.5 ||
            box.height < 43.5 ||
            box.left < Math.max(0, ground.left) - 0.5 ||
            box.right > Math.min(window.innerWidth, ground.right) + 0.5 ||
            box.top < ground.top - 0.5 ||
            box.bottom > ground.bottom + 0.5
          );
        })
        .map(named),
      names: seen.map(named),
    };
  });

type Frame = { width: number; height: number; off: number; foot: number; outside: string[]; cut: string[]; strongest: number };

/** Presses what `selector` finds, or the key H, and reads the dock in every frame until it
    holds still. `back` presses H again so many frames later, on the way. */
const film = (page: Page, selector: string, back = 0) =>
  page.evaluate(
    ({ selector, back }) =>
      new Promise<Frame[]>((resolve) => {
        const bar = document.querySelector<HTMLElement>(".dock")!;
        const ground = bar.querySelector<HTMLElement>(".capsule")!;
        const row = bar.querySelector<HTMLElement>(".dock-row")!;
        const small = bar.querySelector<HTMLElement>(".show")!;
        const press = () => (selector === "h" ? window.dispatchEvent(new KeyboardEvent("keydown", { key: "h" })) : document.querySelector<HTMLElement>(selector)!.click());
        /** How strongly a thing is painted, with what holds it. */
        const strength = (element: Element) => {
          let strength = 1;
          for (let one: Element | null = element; one && one !== bar; one = one.parentElement) {
            const style = getComputedStyle(one);
            if (style.visibility === "hidden") return 0;
            strength *= Number(style.opacity) * Number(/opacity\(([\d.]+)\)/.exec(style.filter)?.[1] ?? 1);
          }
          return strength;
        };
        /** The row's box less what its clip cuts away. */
        const shownOfRow = () => {
          const box = row.getBoundingClientRect();
          const cut = /inset\(([^)]*?)(?: round [^)]*)?\)/.exec(getComputedStyle(row).clipPath)?.[1].split(" ").map(parseFloat);
          const [top, right = top, bottom = top, left = right] = cut ?? [0];
          return { left: box.left + left, top: box.top + top, right: box.right - right, bottom: box.bottom - bottom };
        };
        const frames: Frame[] = [];
        let rest = 0;
        const read = () => {
          const body = ground.getBoundingClientRect();
          const clip = shownOfRow();
          const outside: string[] = [], sliced: string[] = [];
          let strongest = 0;
          for (const element of [...row.querySelectorAll<HTMLElement>("a, button, label, .dock-name"), small]) {
            const painted = strength(element);
            if (painted < 0.05) continue;
            strongest = Math.max(strongest, painted);
            const own = element.getBoundingClientRect();
            const within = element === small ? own : { left: Math.max(own.left, clip.left), top: Math.max(own.top, clip.top), right: Math.min(own.right, clip.right), bottom: Math.min(own.bottom, clip.bottom) };
            if (within.right - within.left <= 0.5 || within.bottom - within.top <= 0.5) continue;
            const lost = Math.max(within.left - own.left, own.right - within.right, within.top - own.top, own.bottom - within.bottom);
            if (painted > 0.25 && lost > 16) sliced.push(element.getAttribute("aria-label") ?? element.textContent!.trim());
            if (within.left < body.left - 1 || within.right > body.right + 1 || within.top < body.top - 1 || within.bottom > body.bottom + 1) outside.push(element.getAttribute("aria-label") ?? element.textContent!.trim());
          }
          frames.push({ width: body.width, height: body.height, off: body.left + body.width / 2 - window.innerWidth / 2, foot: window.innerHeight - body.bottom, outside, cut: sliced, strongest });
          if (back && frames.length === back) press();
          rest = bar.hasAttribute("data-moving") ? 0 : rest + 1;
          if (frames.length > 6 && rest > 4) resolve(frames);
          else requestAnimationFrame(read);
        };
        press();
        requestAnimationFrame(read);
      }),
    { selector, back },
  );

/** One body on its way: whole in the middle, on its own line, with nothing outside it. */
function whole(frames: Frame[]) {
  for (const [i, frame] of frames.entries()) {
    expect(Math.abs(frame.off), `frame ${i}: off the middle`).toBeLessThan(1.5);
    expect(Math.abs(frame.foot - frames[0].foot), `frame ${i}: off its line`).toBeLessThan(1.5);
    expect(frame.outside, `frame ${i}: outside the body`).toEqual([]);
    expect(frame.cut, `frame ${i}: a control seen in part`).toEqual([]);
    expect(frame.strongest, `frame ${i}: an empty body`).toBeGreaterThan(0.15);
  }
}

const SIZES = [
  { name: "a laptop at 125%", width: 1536, height: 695, rows: 1 },
  { name: "a small laptop", width: 1280, height: 720, rows: 1 },
  { name: "a tablet", width: 820, height: 1180, rows: 2 },
  { name: "a large phone", width: 428, height: 926, rows: 2 },
  { name: "a phone", width: 360, height: 740, rows: 2 },
  { name: "the narrowest phone", width: 320, height: 568, rows: 2 },
  { name: "a phone on its side", width: 844, height: 390, rows: 1 },
  { name: "a large phone on its side", width: 926, height: 428, rows: 1 },
];

for (const { name, width, height, rows } of SIZES) {
  test(`stands whole on ${name}, in ${rows === 1 ? "one row" : "two rows"}, with nothing behind a further button`, async ({ page }) => {
    test.skip(!laptop(page), "the window is set here");
    await page.setViewportSize({ width, height });
    await open(page);
    await still(page);
    const seen = await controls(page);
    expect(seen.astray).toEqual([]);
    expect(seen.rows).toBe(rows);
    expect(seen.names).toEqual(expect.arrayContaining(["Back to the gallery", "Demo", "Docs", "Default look", "Pause", "Copy prompt", "Close the dock"]));
    await expect(dock(page).getByRole("button", { name: "More" })).toHaveCount(0);

    // One main action. In two rows on a phone, the icons have the upper one, evenly spread from
    // the way back to the button that closes, and the action is as wide as the dock below them.
    await expect(dock(page).getByRole("button", { name: /DESIGN/ })).toHaveCount(0);
    const prompt = dock(page).getByRole("button", { name: "Copy prompt" });
    const copy = (await prompt.boundingBox())!;
    const ground = (await page.locator(".dock .capsule").boundingBox())!;
    if (width < 600) {
      const icons = seen.names.filter((name) => name !== "Copy prompt");
      expect(icons).toEqual(["Back to the gallery", "Demo", "Docs", expect.stringMatching(/^Palette/), expect.stringMatching(/^Type/), "Default look", "Pause", "Close the dock"]);
      const boxes = await Promise.all(icons.map(async (name) => (await dock(page).locator(`[aria-label="${name}"]`).boundingBox())!));
      const middles = boxes.map((box) => box.x + box.width / 2);
      const steps = middles.slice(1).map((middle, i) => middle - middles[i]);
      expect(Math.max(...steps) - Math.min(...steps), `steps ${steps}`).toBeLessThan(2);
      for (const box of boxes) expect(box.y + box.height).toBeLessThanOrEqual(copy.y + 1);
      expect(copy.width).toBeGreaterThan(ground.width * 0.9);
      expect(await prompt.evaluate((button) => button.scrollWidth - button.clientWidth)).toBeLessThanOrEqual(0);
      // Its words stand on one line at the usual text size.
      expect(copy.height).toBeLessThanOrEqual(48);
      expect(ground.height).toBeLessThanOrEqual(124);
    }
    // Palette and type come as a sheet that leaves the theme in sight.
    if (width < 600 || height < 500) {
      for (const button of [/^Palette/, /^Type/]) {
        await dock(page).getByRole("button", { name: button }).click();
        const sheet = page.locator(".popover:popover-open");
        await expect(sheet).toHaveCSS("opacity", "1");
        expect((await sheet.boundingBox())!.height).toBeLessThanOrEqual(height * 0.4 + 1);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
      }
    }
  });
}

// Five palettes and the visitor's own colour, as discs in the dock or behind one button.
const CHOICE = [
  { name: "a laptop at 125%", width: 1536, height: 695, discs: 6 },
  { name: "a small laptop", width: 1280, height: 720, discs: 6 },
  { name: "a tablet", width: 820, height: 1180, discs: 6 },
  { name: "a large phone", width: 428, height: 926, discs: 0 },
  { name: "a phone on its side", width: 844, height: 390, discs: 0 },
];

for (const { name, width, height, discs } of CHOICE) {
  test(`offers the palettes once on ${name}`, async ({ page }) => {
    test.skip(!laptop(page), "the window is set here");
    await page.setViewportSize({ width, height });
    await open(page);
    await still(page);
    await expect(page.locator(".dock .palette-button")).toBeVisible({ visible: !discs });
    await expect(page.locator(".dock-row .disc").filter({ visible: true })).toHaveCount(discs);
    // Nor is what is not seen on the keyboard's way.
    await dock(page).getByRole("link", { name: "Back to the gallery" }).focus();
    const met: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      met.push(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? ""));
    }
    expect(met.some((label) => label.startsWith("Palette:"))).toBe(!discs);
  });
}

// A name helps to choose. Once its control is pressed it has been read, and it would lie over
// the theme for as long as a hand rests on the mouse.
test("takes a control's name away with the press, until the pointer comes again", async ({ page }) => {
  test.skip(!laptop(page), "names come on pointing, where there is a pointer");
  await open(page);
  await still(page);
  const name = (control: Locator) => () => control.evaluate((element) => Number(getComputedStyle(element, "::after").opacity));
  /** The name has had its time to go or to come. */
  const after = async (control: Locator) => {
    await page.waitForTimeout(600);
    return name(control)();
  };
  for (const control of [dock(page).getByRole("button", { name: /^(Pause|Play)$/ }), page.locator(".dock-row label.disc").nth(1)]) {
    await control.hover();
    await expect.poll(name(control)).toBe(1);
    await page.mouse.down();
    await page.mouse.up();
    expect(await after(control)).toBe(0);
    await page.mouse.move(10, 10);
    await control.hover();
    await expect.poll(name(control)).toBe(1);
    await page.mouse.move(10, 10);
  }
  // The keyboard's place keeps its name through a press: it is where the visitor is.
  const pause = dock(page).getByRole("button", { name: /^(Pause|Play)$/ });
  await dock(page).getByRole("link", { name: "Back to the gallery" }).focus();
  for (let i = 0; i < 12 && !(await pause.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await after(pause)).toBe(1);
});

test("closes into a capsule where it stands, one body all the way, and opens from it", async ({ page }) => {
  await open(page);
  await still(page);
  const shut = await film(page, '.dock-row [aria-label="Close the dock"]');
  whole(shut);
  for (let i = 1; i < shut.length; i++) {
    expect(shut[i].width).toBeLessThanOrEqual(shut[i - 1].width + 0.5);
    expect(shut[i].height).toBeLessThanOrEqual(shut[i - 1].height + 0.5);
  }
  expect(shut.at(-1)!.height).toBeCloseTo(44, 0);
  expect(shut.at(-1)!.width).toBeLessThan(110);
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeHidden();
  const capsule = (await show(page).boundingBox())!;
  expect(Math.round(capsule.height)).toBe(44);
  expect(Math.abs(capsule.x + capsule.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(1.5);

  const again = await film(page, ".dock .show");
  whole(again);
  for (let i = 1; i < again.length; i++) expect(again[i].width).toBeGreaterThanOrEqual(again[i - 1].width - 0.5);
  expect(again.at(-1)!.width).toBeCloseTo(shut[0].width, 0);
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible();
});

test("turns back half way from where it is", async ({ page }) => {
  await open(page);
  await still(page);
  const frames = await film(page, "h", 5);
  whole(frames);
  const narrowest = Math.min(...frames.map((frame) => frame.width));
  const turn = frames.findIndex((frame) => frame.width === narrowest);
  for (let i = 1; i < frames.length; i++) {
    if (i <= turn) expect(frames[i].width).toBeLessThanOrEqual(frames[i - 1].width + 0.5);
    else expect(frames[i].width).toBeGreaterThanOrEqual(frames[i - 1].width - 0.5);
  }
  expect(frames.at(-1)!.width).toBeCloseTo(frames[0].width, -1);
});

test("closes and opens at once for a visitor who asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await still(page);
  const frames = await film(page, "h");
  expect(frames[0].height).toBeCloseTo(44, 0);
});

test("holds the palette in use in the capsule, and opens with the key H from the theme too", async ({ page }) => {
  await open(page);
  await still(page);
  const accent = () => show(page).locator(".disc-mark").evaluate((disc) => getComputedStyle(disc).getPropertyValue("--disc-accent"));
  await page.keyboard.press("h");
  await expect(show(page)).toBeVisible();
  const before = await accent();
  await page.keyboard.press("h");
  await still(page);
  if (page.viewportSize()!.width < 600) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name: "Night" }).check();
  if (page.viewportSize()!.width < 600) await page.keyboard.press("Escape");
  await dock(page).getByRole("button", { name: "Close the dock" }).click();
  await expect.poll(accent).not.toBe(before);
  await page.frameLocator("iframe").getByRole("heading", { level: 1 }).click();
  await page.keyboard.press("h");
  await expect(dock(page).getByRole("button", { name: "Copy prompt" })).toBeVisible();
});

test("keeps the keyboard's place as it closes and opens", async ({ page }) => {
  await open(page);
  await still(page);
  await dock(page).getByRole("button", { name: "Close the dock" }).focus();
  await page.keyboard.press("Enter");
  await expect(show(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dock(page).getByRole("button", { name: "Close the dock" })).toBeFocused();
});

// DESIGN.md, Theme page, and the PO: the address of a theme's page carries no look.
test("writes no look to the address, reads none from it, and offers no link and no second view", async ({ page }) => {
  await open(page);
  const accent = () => page.frameLocator("iframe").locator("html").evaluate((root) => getComputedStyle(root).getPropertyValue("--color-accent").trim());
  const first = await accent();
  if (page.viewportSize()!.width < 600) await dock(page).getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name: "Night" }).check();
  if (page.viewportSize()!.width < 600) await page.keyboard.press("Escape");
  await expect.poll(accent).not.toBe(first);
  const night = await accent();
  await expect(page).toHaveURL(address);
  await open(page, "?palette=sand");
  await expect.poll(accent).toBe(night);
  await expect(page.getByRole("button", { name: "Copy link" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "View" })).toHaveCount(0);
  await expect(page.locator(".carrier iframe")).toHaveAttribute("title", "Fixture");
});

// DESIGN.md, Theme page: a finger cannot point at an icon for its name, so a phone says it after
// the press, above the dock, and a moment later it is gone. Drawn together while the page is
// used, the dock holds the icon of the page in view and the main action.
test.describe("by a finger on a phone", () => {
  test.skip(({ hasTouch, viewport }) => !hasTouch || viewport!.width >= 600, "a finger on a phone");
  const name = (page: Page) => page.getByRole("status").and(page.locator(".note"));

  test("says the name of the page whose icon was pressed, and takes it away by itself", async ({ page }) => {
    await open(page);
    await dock(page).getByRole("link", { name: "Docs" }).tap();
    await expect(name(page)).toHaveAttribute("data-shown", "true");
    await expect(name(page)).toContainText("Docs");
    await dock(page).getByRole("link", { name: "Demo" }).tap();
    await expect(name(page)).toContainText("Demo");
    await expect(name(page)).not.toHaveAttribute("data-shown", { timeout: 3000 });
  });

  test("draws together to the icon of the page in view and the main action, and opens at a tap on it", async ({ page }) => {
    await open(page);
    await page.frameLocator("iframe").locator("html").evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));
    await expect(page.locator(".dock[data-slim]")).toBeAttached();
    const links = dock(page).getByRole("navigation", { name: "Pages of the theme" }).getByRole("link").filter({ visible: true });
    await expect(links).toHaveCount(1);
    await expect(links).toHaveAccessibleName("Demo");
    const prompt = dock(page).getByRole("button", { name: "Copy prompt" });
    await expect(prompt).toHaveText(/Copy prompt/);
    const [icon, action] = [(await links.boundingBox())!, (await prompt.boundingBox())!];
    expect(Math.abs(icon.y - action.y), "one row").toBeLessThan(2);
    await links.tap();
    await expect(page.locator(".dock[data-slim]")).toHaveCount(0);
    await expect(links).toHaveCount(2);
  });
});
