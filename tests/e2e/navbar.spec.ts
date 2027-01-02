// The navbar (DESIGN.md, Navbar; PRD, FR-09): what it holds, small and open, and its way in
// and out, a frame at a time: never a body without its contents, never contents outside it,
// and no size that jumps, turned back half way and from one menu to the next. The page's
// clock is held and stepped, so that every frame of every movement is read.
import { expect, test, type Page } from "@playwright/test";
import { openBar, SLOW } from "./gallery-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;
const bar = (page: Page) => page.locator(".navbar");

type Rect = { left: number; top: number; right: number; bottom: number };
type Thing = { name: string; small: boolean; shown: number; rect: Rect };
type Frame = { body: Rect; things: Thing[] };

/** The body this frame, and each thing in it, as much of it as is let through and how strongly. */
const read = (page: Page) =>
  page.evaluate((): Frame => {
    const { left, top, right, bottom } = document.querySelector(".nav-capsule")!.getBoundingClientRect();
    const things = [...document.querySelectorAll<HTMLElement>(".navbar [data-item], .nav-small > *")].map((element) => {
      let shown = 1;
      const rect = element.getBoundingClientRect();
      let cut = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      for (let one: Element | null = element; one && one !== document.body; one = one.parentElement) {
        const style = getComputedStyle(one);
        if (style.visibility === "hidden") shown = 0;
        shown *= Number(style.opacity) * Number(style.filter.match(/opacity\(([\d.]+)\)/)?.[1] ?? 1);
        const box = one.getBoundingClientRect();
        const inset = style.clipPath.match(/^inset\((.*?)(?: round .*)?\)$/)?.[1].split(" ").map(parseFloat);
        if (inset) {
          const [t, r = t, b = t, l = r] = inset;
          cut = { left: Math.max(cut.left, box.left + l), top: Math.max(cut.top, box.top + t), right: Math.min(cut.right, box.right - r), bottom: Math.min(cut.bottom, box.bottom - b) };
        }
        if (one !== element && style.overflowY !== "visible") {
          cut = { left: Math.max(cut.left, box.left), top: Math.max(cut.top, box.top), right: Math.min(cut.right, box.right), bottom: Math.min(cut.bottom, box.bottom) };
        }
      }
      if (cut.right - cut.left < 1 || cut.bottom - cut.top < 1) shown = 0;
      const name = element.getAttribute("aria-label") || element.textContent!.trim().slice(0, 24) || element.getAttribute("class") || "";
      return { name, small: !!element.closest(".nav-small"), shown, rect: cut };
    });
    return { body: { left, top, right, bottom }, things };
  });

/** Steps the held clock a frame at a time for so long, and reads each frame. */
async function frames(page: Page, milliseconds: number) {
  const seen: Frame[] = [];
  for (let time = 0; time < milliseconds; time += 16) {
    await page.clock.runFor(16);
    seen.push(await read(page));
  }
  return seen;
}

const width = ({ left, right }: Rect) => right - left;
const height = ({ top, bottom }: Rect) => bottom - top;

/** What is wrong in the frames of a movement: nothing, where it is done well. */
function faults(seen: Frame[]) {
  const wrong: string[] = [];
  const span = (measure: (rect: Rect) => number) => {
    const all = seen.map(({ body }) => measure(body));
    return Math.max(...all) - Math.min(...all);
  };
  // No frame takes more than a seventh of the whole way: a jump takes all of it.
  const [wide, high] = [span(width) / 7 + 3, span(height) / 7 + 3];
  seen.forEach(({ body, things }, at) => {
    const visible = things.filter((thing) => thing.shown > 0.15 && width(thing.rect) * height(thing.rect) > 40);
    for (const thing of things.filter((thing) => thing.shown > 0.05)) {
      const { rect } = thing;
      if (rect.left < body.left - 1.5 || rect.top < body.top - 1.5 || rect.right > body.right + 1.5 || rect.bottom > body.bottom + 1.5)
        wrong.push(`frame ${at}: ${thing.name} stands outside the body`);
    }
    if (!visible.length) wrong.push(`frame ${at}: the body is empty, ${Math.round(width(body))}x${Math.round(height(body))}`);
    if (!at) return;
    const before = seen[at - 1].body;
    if (Math.abs(width(body) - width(before)) > wide) wrong.push(`frame ${at}: its width jumps ${Math.round(width(before))} to ${Math.round(width(body))}`);
    if (Math.abs(height(body) - height(before)) > high) wrong.push(`frame ${at}: its height jumps ${Math.round(height(before))} to ${Math.round(height(body))}`);
  });
  return wrong;
}
/** The gallery with its clock held, its script running, and the bar at rest. Time passes
    only as the test steps it. */
async function held(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto("/");
  await expect(bar(page)).toHaveAttribute("data-open", /true|false/, SLOW);
  await page.clock.pauseAt(60_000);
  await page.clock.runFor(1000);
}

/** The laptop's bar, shrunk, with the pointer away. */
async function small(page: Page) {
  await page.mouse.move(700, 600);
  await page.clock.runFor(6000);
  await expect(bar(page)).toHaveAttribute("data-open", "false");
  await page.clock.runFor(1000);
}

test.describe("what it holds", () => {
  test("is the logo and the search icon when small, and the number only while filtering", async ({ page }) => {
    await page.goto("/");
    await expect(bar(page)).toHaveAttribute("data-open", "false", SLOW);
    const small = page.locator(".nav-small");
    await expect(small.locator("img:visible")).toHaveCount(1);
    await expect(small.locator("svg")).toHaveCount(1);
    await expect(small).toHaveText("");
    await openBar(page);
    await page.getByRole("searchbox", { name: "Search themes" }).fill("quire");
    await expect(small).toHaveText("1");
  });

  test("is four groups parted by thin rules, its icons without words, and no more", async ({ page }) => {
    test.skip(!laptop(page), "a tablet and a phone have a sheet");
    await page.goto("/");
    await openBar(page);
    await expect(page.locator(".nav-rule")).toHaveCount(3);
    // Sixteen px of room on each side of a rule, between what the groups hold.
    const room = await page.locator(".nav-rule").evaluateAll((rules) =>
      rules.map((rule) => {
        const { marginLeft, marginRight, width } = getComputedStyle(rule);
        return [marginLeft, marginRight, width];
      }),
    );
    expect(room).toEqual(Array(3).fill(["16px", "16px", "1px"]));
    for (const name of ["Kind", "Mood", "Tone"]) {
      const filter = bar(page).getByRole("button", { name, exact: true });
      await expect(filter).toHaveText(name);
      await expect(filter.locator("svg")).toHaveCount(0);
    }
    for (const name of ["Pick for me", "How it works", "Pause previews", "Mode"]) {
      const icon = bar(page).getByRole("button", { name, exact: true });
      await expect(icon, name).toHaveText("", { useInnerText: true });
      const tip = () => icon.evaluate((element) => Number(getComputedStyle(element, "::after").opacity));
      expect(await tip(), name).toBe(0);
      await icon.hover();
      await expect.poll(tip, `${name}, pointed at`).toBe(1);
      await page.mouse.move(700, 600);
      await icon.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect.poll(tip, `${name}, focused`).toBe(1);
    }
    await expect(page.getByRole("radio", { name: /^(Grid|Canvas)$/ })).toHaveCount(0);
    await expect(bar(page).getByRole("link", { name: /Contact|GitHub/ })).toHaveCount(0);
  });

  test("squeezes no icon and no name, on every narrow width", async ({ page }) => {
    test.skip(laptop(page), "a laptop's bar is one row");
    for (const width of [320, 390, 428, 820]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/");
      await openBar(page);
      for (const name of ["Pick for me", "How it works", "Pause previews", "Mode"]) {
        const button = page.locator(".nav-full").getByRole("button", { name, exact: true });
        // Where one icon takes another's place, the one in force.
        expect((await button.locator(":scope > svg, .melt > [data-now]").boundingBox())!.width, `${name} at ${width}`).toBeGreaterThanOrEqual(18);
        expect(await button.evaluate((element) => element.scrollWidth - element.clientWidth), `${name} at ${width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("its way in and out on a laptop, a frame at a time", () => {
  test.describe.configure({ timeout: 120_000 });
  test.beforeEach(({ page }) => test.skip(!laptop(page), "a tablet and a phone have a sheet"));

  test("grows out of the small one, and draws back into it", async ({ page }) => {
    await held(page);
    await small(page);
    await page.keyboard.press("/");
    const opening = await frames(page, 800);
    expect(faults(opening)).toEqual([]);
    expect(width(opening.at(-1)!.body)).toBeGreaterThan(600);
    await page.keyboard.press("Escape");
    await page.mouse.move(700, 600);
    await page.clock.runFor(800);
    const closing = await frames(page, 1000);
    expect(faults(closing)).toEqual([]);
    expect(width(closing.at(-1)!.body)).toBeLessThan(160);
    // The contents of the row leave first, and the body draws in after them.
    const left = closing.findIndex((frame) => frame.things.every((thing) => thing.small || thing.shown < 0.05));
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left).toBeLessThan(closing.findIndex((frame) => width(frame.body) < 170));
  });

  test("turns back from wherever it is", async ({ page }) => {
    await held(page);
    await small(page);
    await page.keyboard.press("/");
    const half = await frames(page, 160);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    const back = await frames(page, 100);
    await page.keyboard.press("/");
    const again = await frames(page, 800);
    expect(faults([...half, ...back, ...again])).toEqual([]);
    expect(width(again.at(-1)!.body)).toBeGreaterThan(600);
  });

  test("comes at once for a visitor who asks for less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await held(page);
    await small(page);
    await page.keyboard.press("/");
    const [first] = await frames(page, 48);
    await page.clock.runFor(800);
    expect(width(first.body)).toBe(width((await read(page)).body));
    expect(width(first.body)).toBeGreaterThan(600);
  });
});

test.describe("its sheet on a tablet and a phone, a frame at a time", () => {
  test.describe.configure({ timeout: 120_000 });
  test.beforeEach(({ page }) => test.skip(laptop(page), "a laptop's bar opens in its row"));

  const tapSmall = (page: Page) => page.locator(".nav-small").tap();
  const tapBeside = (page: Page) => page.touchscreen.tap(page.viewportSize()!.width / 2, page.viewportSize()!.height - 40);

  test("grows out of the capsule, goes back into it, and turns back half way", async ({ page }) => {
    await held(page);
    await expect(bar(page)).toHaveAttribute("data-open", "false");
    const capsule = (await read(page)).body;
    await tapSmall(page);
    const opening = await frames(page, 800);
    expect(faults(opening)).toEqual([]);
    expect(height(opening.at(-1)!.body)).toBeGreaterThan(160);
    expect(opening.at(-1)!.body.top).toBe(capsule.top);
    await tapBeside(page);
    const closing = await frames(page, 700);
    expect(faults(closing)).toEqual([]);
    expect(width(closing.at(-1)!.body)).toBe(width(capsule));
    await expect(page).toHaveURL(/\/$/);

    await tapSmall(page);
    const half = await frames(page, 200);
    await tapBeside(page);
    const back = await frames(page, 700);
    expect(faults([...half, ...back])).toEqual([]);
    await tapSmall(page);
    expect(faults(await frames(page, 800))).toEqual([]);
    await expect(page.getByRole("searchbox", { name: "Search themes" })).toBeInViewport();
  });

  test("runs to its new height as a row comes into it", async ({ page }) => {
    await held(page);
    await tapSmall(page);
    await page.clock.runFor(1000);
    const before = height((await read(page)).body);
    await page.getByRole("button", { name: "Tone" }).tap();
    await page.clock.runFor(1000);
    await page.locator("#filter-tone").getByRole("button", { name: /^Dark/ }).tap();
    const growing = await frames(page, 600);
    expect(faults(growing)).toEqual([]);
    expect(height(growing.at(-1)!.body)).toBeGreaterThan(before + 20);
  });
});
