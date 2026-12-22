// The gallery (PRD, FR-01 to FR-06, FR-14, FR-24). Nothing here depends on how many
// themes there are.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { defaultSettings } from "../../src/engine/settings";
import { matches, NO_QUERY, panelOf, type Query } from "../../src/shell/gallery/query";
import { draw } from "./draw";
import { themes } from "../../src/themes";

const [first] = themes;
const panels = themes.map(panelOf);
const found = (query: Partial<Query>) => panels.filter((panel) => matches(panel, { ...NO_QUERY, ...query }));
const titled = (word: string) => word[0].toUpperCase() + word.slice(1);
const counted = (count: number) => (count === 1 ? "1 theme" : `${count} themes`);

const list = (page: Page) => page.getByRole("list", { name: "Themes" });
const items = (page: Page) => list(page).getByRole("listitem");
const link = (page: Page, name: string) => list(page).getByRole("link", { name: new RegExp(`^${name} `) });
const search = (page: Page) => page.getByRole("searchbox", { name: "Search themes" });
const cord = (page: Page) => page.getByRole("button", { name: /^Mode:/ });

/** How far the first panel has travelled from where it hung. */
const left = async (locator: Locator) => (await locator.boundingBox())!.x;
/** How far the middle of an element is from the middle of the window. */
const offMiddle = async (page: Page, locator: Locator) => {
  const box = (await locator.boundingBox())!;
  return Math.abs(box.x + box.width / 2 - page.viewportSize()!.width / 2);
};
/** A panel holds the focus in its link. */
const holdsFocus = (item: Locator) => item.evaluate((el) => document.activeElement === el.querySelector("a"));

async function open(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

/** The filters stand in the bar on the laptop, and in a sheet below it. */
async function filters(page: Page) {
  const button = page.getByRole("button", { name: /^Filters/ });
  if (await button.isVisible()) {
    await button.click();
    return page.getByRole("dialog", { name: "Filters" });
  }
  return page.getByRole("region", { name: "Filters and arrangement" });
}

/** A finger drawn across the screen, as a browser reports one. */
async function swipe(page: Page, from: [number, number], to: [number, number]) {
  const touch = await page.context().newCDPSession(page);
  const at = (step: number) => [{ x: from[0] + (to[0] - from[0]) * step, y: from[1] + (to[1] - from[1]) * step }];
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let step = 1; step <= 8; step++) {
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(step / 8) });
    await page.waitForTimeout(16);
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.describe("the rail", () => {
  test("hangs every theme as a link", async ({ page }) => {
    await open(page);
    await expect(items(page)).toHaveCount(themes.length);
    for (const theme of themes) {
      await expect(link(page, theme.name)).toHaveAttribute("href", `/themes/${theme.slug}`);
      await expect(link(page, theme.name)).toContainText(titled(theme.mood));
    }
    await expect.poll(() => link(page, first.name).locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test("opens a theme's page from its panel, and leads back", async ({ page }) => {
    await open(page);
    // The rail is breathing, so the panel never holds still; a visitor does not wait for it.
    await link(page, first.name).click({ force: true });
    await expect(page).toHaveURL(`/themes/${first.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(first.name);
    await page.getByRole("link", { name: "Back to the rail" }).click();
    await expect(page).toHaveURL("/");
    await expect(link(page, first.name)).toBeVisible();
  });

  test("breathes until it is first touched", async ({ page }) => {
    await open(page);
    const breathing = () =>
      page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "breathe").length);
    await expect.poll(breathing).toBeGreaterThan(0);
    await page.keyboard.press("ArrowRight");
    await expect.poll(breathing).toBe(0);
  });

  test("moves a panel at a time by arrow keys, and to its ends by Home and End", async ({ page }) => {
    await open(page);
    const start = await left(items(page).first());
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => left(items(page).first())).toBeLessThan(start - 40);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");

    await link(page, first.name).focus();
    await page.keyboard.press("End");
    const last = items(page).last();
    await expect.poll(() => holdsFocus(last)).toBe(true);
    await expect.poll(() => offMiddle(page, last)).toBeLessThan(6);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => holdsFocus(items(page).nth(-2))).toBe(true);
    await page.keyboard.press("Home");
    await expect(link(page, first.name)).toBeFocused();
    await expect.poll(() => offMiddle(page, items(page).first())).toBeLessThan(6);
  });

  test("brings a panel reached by Tab into the window", async ({ page }) => {
    await open(page);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 12 && !(await link(page, first.name).evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(link(page, first.name)).toBeFocused();
    await expect.poll(() => offMiddle(page, items(page).first())).toBeLessThan(6);
  });

  test("moves by the wheel, and lets the page scroll once it ends", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "a finger has no wheel");
    await open(page);
    const start = await left(items(page).first());
    await items(page).first().hover();
    await page.mouse.wheel(0, 400);
    await expect.poll(() => left(items(page).first())).toBeCloseTo(start - 400, -1);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.mouse.wheel(400, 0);
    await expect.poll(() => left(items(page).first())).toBeCloseTo(start - 800, -1);
    await page.mouse.wheel(0, 20_000);
    await page.waitForTimeout(700);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test("is dragged and thrown, and a drag is not a click", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "drawn by a finger below");
    await open(page);
    const start = await left(items(page).first());
    const box = (await link(page, first.name).boundingBox())!;
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x - 100, box.y + 200, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => left(items(page).first())).toBeLessThan(start - 280);
    await expect(page).toHaveURL("/");
  });

  test("is swiped by a finger, and rests on a panel on the phone", async ({ page, hasTouch, viewport }) => {
    test.skip(!hasTouch, "a mouse drags it above");
    await open(page);
    const start = await left(items(page).first());
    const box = (await items(page).first().boundingBox())!;
    const middle = box.y + box.height / 2;
    await swipe(page, [viewport!.width * 0.8, middle], [viewport!.width * 0.2, middle]);
    await expect.poll(() => left(items(page).first())).toBeLessThan(start - 150);
    await expect(page).toHaveURL("/");
    if (viewport!.width < 768) {
      await expect
        .poll(async () => Math.min(...(await Promise.all((await items(page).all()).map((item) => offMiddle(page, item))))))
        .toBeLessThan(6);
    }
  });

  test("keeps the headline, the tape, the rail, and the bar clear of each other", async ({ page }, { project }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); // nothing breathes while it is measured
    const sizes = {
      laptop: [[1440, 900], [1366, 768], [1360, 768], [1280, 720], [1024, 768]],
      // Turned on its side, and a phone with little height, too.
      tablet: [[820, 1180], [1023, 600]],
      phone: [[390, 844], [375, 667]],
    }[project.name]!;
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      // With nothing chosen, and with a filter chosen, when the bar holds the most.
      for (const path of ["/", `/?tone=${panelOf(first).tone}`]) {
        await open(page, path);
        // And with the counts of a full rail: a tone or a use reaches two digits, and the
        // labels must still keep their rows.
        await page.locator('.bar [role="group"]:not([aria-label="Mood"]) .label .type-measure').evaluateAll((counts) => counts.forEach((count) => (count.textContent = "15")));
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `no sideways scroll at ${width}x${height}`).toBeLessThanOrEqual(width);
        const [tape, rail, cloth, bar] = [await box(".tape-window"), await box(".rail-line"), await box(".cloth"), await box(".bar")];
        expect(tape.y + tape.height, `tape above the rail at ${width}x${height}${path}`).toBeLessThan(rail.y);
        expect(cloth.y + cloth.height, `panels above the bar at ${width}x${height}${path}`).toBeLessThanOrEqual(bar.y);
      }
    }
  });

  test("sizes the panels by the room that is really left above the bar", async ({ page, viewport }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    const before = await box(".cloth");
    // A bar taller than any the stylesheet knows of, as large type or a longer word would make it.
    await page.addStyleTag({ content: `.bar { min-height: ${Math.round(viewport!.height * 0.3)}px !important }` });
    await expect.poll(async () => (await box(".cloth")).height).toBeLessThan(before.height);
    const [cloth, bar] = [await box(".cloth"), await box(".bar")];
    expect(cloth.y + cloth.height).toBeLessThanOrEqual(bar.y);
  });

  test("never makes the page scroll sideways", async ({ page }) => {
    await open(page);
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: page.viewportSize()!.height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}`).toBeLessThanOrEqual(width);
    }
  });
});

test.describe("the first paint", () => {
  test("holds still on a phone once the rail's room is measured", async ({ page }, { project }) => {
    test.skip(project.name !== "phone", "the size the performance test measures a phone at");
    await page.setViewportSize({ width: 412, height: 823 });
    await page.addInitScript(() => {
      const store = window as unknown as { shifted: number };
      store.shifted = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) store.shifted += (entry as PerformanceEntry & { value: number }).value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await open(page);
    // Two frames, so that what the last one moved has been reported.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await page.evaluate(() => (window as unknown as { shifted: number }).shifted)).toBeLessThan(0.005);
  });
});

test.describe("on a tablet held upright", () => {
  test("hangs two whole panels of 360 by 480 px and the edge of a third", async ({ page }, { project }) => {
    test.skip(project.name !== "tablet", "its own size");
    await open(page);
    const cloth = (at: number) => items(page).nth(at).locator(".cloth");
    // As laid out: what the breathing rail turns is not measured.
    const size = await cloth(0).evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
    expect(Math.abs(size[0] - 360), "width").toBeLessThanOrEqual(2);
    expect(Math.abs(size[1] - 480), "height").toBeLessThanOrEqual(2);
    const [one, two, three] = await Promise.all([0, 1, 2].map(async (at) => (await cloth(at).boundingBox())!));
    expect(one.x).toBeGreaterThanOrEqual(0);
    expect(two.x + two.width).toBeLessThanOrEqual(820);
    expect(three.x).toBeLessThan(820);
    const bar = (await page.locator(".bar").boundingBox())!;
    expect(one.y + one.height).toBeLessThanOrEqual(bar.y);
  });
});

test.describe("the wall", () => {
  test("shows every theme at once, and is remembered", async ({ page }, { project }) => {
    await open(page);
    await page.getByRole("button", { name: "Wall" }).click();
    await expect(page.getByRole("button", { name: "Wall" })).toHaveAttribute("aria-pressed", "true");
    const columns = () =>
      items(page).evaluateAll((all) => new Set(all.map((item) => Math.round(item.getBoundingClientRect().x))).size);
    const expected = { laptop: 5, tablet: 3, phone: 2 }[project.name];
    await expect.poll(columns).toBe(expected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    await page.reload();
    await expect.poll(columns).toBe(expected);
    await page.getByRole("button", { name: "Rail" }).click();
    await expect.poll(columns).toBe(themes.length);
    await page.reload();
    await expect(page.getByRole("button", { name: "Rail" })).toHaveAttribute("aria-pressed", "true");
  });
});

/** What is done to the panels while the gallery is rearranged, watched at every change. */
async function rearranging(page: Page, act: () => Promise<unknown>) {
  await page.evaluate(() => {
    const seen = { stretch: 0, rise: 0, slide: 0, taken: 0, carried: 0, outOfTurn: 0, sidelong: 0, widened: 0, early: 0, swung: 0 };
    Object.assign(window, { seen });
    // The panels that were carried, and those that swung without having been.
    const borneOnce = new Set<Element>();
    const swung = new Set<Element>();
    // By what is written to them, not by frames: a busy machine drops those.
    const watch = () => {
      const carried: DOMRect[] = [];
      for (const item of document.querySelectorAll<HTMLElement>(".track > .hung")) {
        const borne = item.dataset.carried !== undefined;
        if (borne) {
          carried.push(item.querySelector(".cloth")!.getBoundingClientRect());
          borneOnce.add(item);
        }
        // A panel slides and is rearranged as a whole; what is lifted is all but its rail.
        for (const part of [item, item.querySelector<HTMLElement>(":scope > .breath")!]) {
          const { transform } = getComputedStyle(part);
          const at = new DOMMatrix(transform === "none" ? undefined : transform);
          seen.stretch = Math.max(seen.stretch, Math.abs(Math.hypot(at.a, at.b) - Math.hypot(at.c, at.d)));
          seen.slide = Math.max(seen.slide, Math.abs(at.e));
          if (borne) continue;
          seen.rise = Math.max(seen.rise, Math.abs(at.f));
          seen.sidelong = Math.max(seen.sidelong, Math.abs(at.e));
        }
        if (borneOnce.has(item)) continue;
        // How far its hanger has swung, and whether it did so while it was still on its way down.
        const tilt = Math.abs(Number(/rotate\((-?[\d.]+)deg\)/.exec(item.querySelector<HTMLElement>(".sway")!.style.transform)?.[1] ?? 0));
        if (tilt > 0.5) swung.add(item);
        const lifted = new DOMMatrix(getComputedStyle(item.querySelector(":scope > .breath")!).transform.replace("none", "")).f;
        if (Math.abs(lifted) > 20) seen.early = Math.max(seen.early, tilt);
        seen.swung = swung.size;
      }
      seen.carried = Math.max(seen.carried, carried.length);
      // Carried in their order, side by side: none passes behind or in front of another.
      for (let i = 1; i < carried.length; i++) {
        seen.outOfTurn = Math.max(seen.outOfTurn, carried[i - 1].right - carried[i].left);
      }
      seen.taken = Math.max(seen.taken, document.querySelectorAll(".ghosts > .hung").length);
      seen.widened = Math.max(seen.widened, document.documentElement.scrollWidth - window.innerWidth);
    };
    new MutationObserver(watch).observe(document.querySelector(".gallery")!, {
      subtree: true,
      childList: true,
      attributeFilter: ["style", "data-carried"],
    });
  });
  await act();
  await page.waitForTimeout(1600);
  return page.evaluate(
    () =>
      (window as unknown as { seen: Record<"stretch" | "rise" | "slide" | "taken" | "carried" | "outOfTurn" | "sidelong" | "widened" | "early" | "swung", number> })
        .seen,
  );
}

// A second line under a long name shortened that panel's picture beside its neighbours'.
test("keeps each panel's name and mood on one line, on the rail and on the wall", async ({ page, viewport }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The smallest phone, too.
  const sizes = [viewport!, ...(viewport!.width < 768 ? [{ width: 375, height: 667 }] : [])];
  for (const size of sizes) {
    await page.setViewportSize(size);
    await open(page);
    for (const arrangement of ["Rail", "Wall"]) {
      await page.getByRole("button", { name: arrangement }).click();
      const under = await page.locator(".track .cloth-label").evaluateAll((labels) =>
        labels.filter((label) => (label.children[1] as HTMLElement).offsetTop >= (label.children[0] as HTMLElement).offsetTop + (label.children[0] as HTMLElement).offsetHeight - 2).map((label) => label.textContent),
      );
      expect(under, `${arrangement} at ${size.width}x${size.height}`).toEqual([]);
    }
  }
});

// Fifteen rooms fetched as their panels came into sight brought every theme's typefaces
// with the gallery, a fifth of its first load.
test("fetches a fitting room only when the visitor comes near its panel", async ({ page, hasTouch }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/themes/")) asked.push(pathname);
  });
  await open(page);
  await page.waitForTimeout(1000);
  expect(asked).toEqual([]);
  const link = items(page).first().getByRole("link");
  if (hasTouch) await link.dispatchEvent("pointerover", { pointerType: "touch", bubbles: true });
  // A panel breathes until the rail is touched, so it never stands quite still.
  else await link.hover({ force: true });
  await expect.poll(() => asked).toContain(`/themes/${first.slug}`);
});

test.describe("rearranging", () => {
  test("carries the row in sight between rail and wall, and hangs the rest", async ({ page }, { project }) => {
    await open(page);
    const columns = { laptop: 5, tablet: 3, phone: 2 }[project.name]!;
    for (const name of ["Wall", "Rail"]) {
      const seen = await rearranging(page, () => page.getByRole("button", { name }).click());
      expect(seen.carried, `carried to the ${name}`).toBe(columns);
      // Nearer or further, never out of shape, never across one another.
      expect(seen.stretch, `stretched for the ${name}`).toBeLessThan(0.01);
      expect(seen.outOfTurn, `crossing on the way to the ${name}`).toBeLessThan(8);
      // Everything else is hung from just above its own place.
      expect(seen.rise, `flown to the ${name}`).toBeLessThanOrEqual(48);
      expect(seen.sidelong, `flown to the ${name}`).toBeLessThan(2);
      expect(seen.widened, `the page widened for the ${name}`).toBeLessThanOrEqual(0);
      await expect(page.locator(".hung[data-carried]")).toHaveCount(0);
      await expect(page.locator(".ghosts > .hung")).toHaveCount(0);
    }
  });

  test("lands the rows below with the swing the carried row has", async ({ page }) => {
    await open(page);
    // Whatever swung as the page came up has come to rest.
    await page.waitForTimeout(1500);
    const seen = await rearranging(page, () => page.getByRole("button", { name: "Wall" }).click());
    expect(seen.swung, "rows below that swung").toBeGreaterThan(0);
    // Its hanger takes the weight when it is hung, not while it is still in the air.
    expect(seen.early, "degrees of swing before landing").toBeLessThan(0.5);
  });

  test("flies no panel from one row of the wall to another", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Wall" }).click();
    await page.waitForTimeout(1600);
    // The last theme, which hangs in the last row, is brought to the top one.
    const seen = await rearranging(page, () => search(page).fill(themes.at(-1)!.name));
    expect(seen.rise).toBeLessThanOrEqual(48);
    const back = await rearranging(page, () => search(page).fill(""));
    expect(back.rise).toBeLessThanOrEqual(48);
    expect(back.stretch).toBeLessThan(0.02);
    await expect(items(page)).toHaveCount(themes.length);
  });

  test("slides along the rail what stays on it, and takes off what leaves", async ({ page }) => {
    await open(page);
    // Narrowed to the last theme made, the ones before it leave and it moves up.
    const last = themes[themes.length - 1];
    const seen = await rearranging(page, () => search(page).fill(last.name));
    expect(seen.carried).toBe(0);
    expect(seen.taken).toBeGreaterThan(0);
    expect(seen.slide).toBeGreaterThan(40);
    expect(seen.rise).toBeLessThan(2);
    await expect(page.locator(".ghosts > .hung")).toHaveCount(0);
  });

  test("leaves what is taken off out of the list, the links, and the way of a pointer", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Wall" }).click();
    const layer = page.locator(".ghosts");
    await expect(layer).toHaveAttribute("aria-hidden", "true");
    await expect(layer).toHaveAttribute("inert", "");
    await expect(layer).toHaveCSS("pointer-events", "none");
    await expect(items(page)).toHaveCount(themes.length);
    await expect(page.getByRole("link", { name: new RegExp(`^${first.name} `) })).toHaveCount(1);
  });
});

test.describe("search and filters", () => {
  test("find a theme by its name, its other names, its mood, and its traits", async ({ page }) => {
    await open(page);
    for (const q of [first.name.slice(0, 4), first.otherNames.at(-1)!, first.mood, first.traits[0]]) {
      await search(page).fill(q);
      await expect(link(page, first.name)).toBeVisible();
      await expect(items(page)).toHaveCount(found({ q }).length);
      expect(new URL(page.url()).searchParams.get("q")).toBe(q);
    }
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(items(page)).toHaveCount(themes.length);
    await expect(page).toHaveURL("/");
  });

  test("keeps what is typed in sight", async ({ page }) => {
    await open(page);
    await search(page).fill("Glassmorphism");
    expect(await search(page).evaluate((input) => input.scrollWidth - input.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("say so when nothing matches, and offer the way back", async ({ page }) => {
    await open(page);
    await search(page).fill("no such theme");
    await expect(page.getByText("Nothing on the rail fits that.")).toBeVisible();
    await expect(items(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Pick for me" })).toBeDisabled();
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await expect(items(page)).toHaveCount(themes.length);
    await expect(search(page)).toHaveValue("");
    await expect(page).toHaveURL("/");
  });

  test("leaves the bare hanger to be flicked, on the wall too", async ({ page, hasTouch }) => {
    await open(page, "/?q=no+such+theme");
    const hanger = page.locator(".empty-rail .loose");
    const swung = () => page.locator(".empty-rail .empty-hanger").evaluate((element) => (element as HTMLElement).style.transform);
    // Flicked one way on the rail, and back again on the wall.
    for (const [arrangement, way] of [["Rail", 1], ["Wall", -1]] as const) {
      await page.getByRole("button", { name: arrangement }).click();
      await expect.poll(swung, { timeout: 10_000 }).toBe("");
      const start = (await hanger.boundingBox())!;
      const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
      await draw(page, from, { x: from.x + way * 60, y: from.y }, hasTouch);
      await expect.poll(async () => way * ((await hanger.boundingBox())!.x - start.x), { message: arrangement }).toBeGreaterThan(30);
    }
    // The way back is still there to be pressed.
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await expect(items(page)).toHaveCount(themes.length);
  });

  test("narrow by mood, tone, and use, show the counts, and stand in the address", async ({ page }) => {
    await open(page);
    const panel = panelOf(first);
    let where = await filters(page);
    const label = (group: string, value: string) => where.getByRole("group", { name: group }).getByRole("button", { name: new RegExp(`^${titled(value)} \\d`) });

    await expect(label("Mood", first.mood)).toHaveText(new RegExp(String(found({ mood: first.mood }).length)));
    const none = (["calm", "refined", "bold", "playful", "retro", "futuristic", "technical"] as const).find((mood) => !found({ mood }).length);
    if (none) await expect(label("Mood", none)).toBeDisabled();

    await label("Mood", first.mood).click();
    await expect(label("Mood", first.mood)).toHaveAttribute("aria-pressed", "true");
    await label("Tone", panel.tone).click();
    await label("Good for", first.goodFor[0]).click();
    const query = { mood: first.mood, tone: panel.tone, use: first.goodFor[0] };
    await expect(page).toHaveURL(`/?mood=${query.mood}&tone=${query.tone}&for=${query.use}`);
    await expect(items(page)).toHaveCount(found(query).length);
    await expect(page.getByRole("status")).toHaveText(counted(found(query).length));

    await page.reload();
    await expect(items(page)).toHaveCount(found(query).length);
    where = await filters(page);
    await expect(label("Mood", first.mood)).toHaveAttribute("aria-pressed", "true");
    // Pressing a pressed label lets it go.
    await label("Mood", first.mood).click();
    await expect(label("Mood", first.mood)).toHaveAttribute("aria-pressed", "false");
    await expect(page).toHaveURL(`/?tone=${query.tone}&for=${query.use}`);
  });

  test("are cleared in one press, and the search stays", async ({ page }) => {
    await open(page, `/?q=${first.slug}&mood=${first.mood}&tone=${panelOf(first).tone}`);
    let where = page.getByRole("region", { name: "Filters and arrangement" });
    if (await where.getByRole("button", { name: /^Filters/ }).isVisible()) where = await filters(page);
    await where.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(`/?q=${first.slug}`);
    await expect(where.locator('.label[aria-pressed="true"]')).toHaveCount(0);
  });

  test("combine with each other", async ({ page }) => {
    await open(page, `/?q=${first.slug}&mood=${first.mood}`);
    await expect(items(page)).toHaveCount(found({ q: first.slug, mood: first.mood }).length);
    await expect(search(page)).toHaveValue(first.slug);
  });

  test("ignore what they do not know in the address, and show a search as text only", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await open(page, "/?mood=angry&tone=__proto__&for=%3Cscript%3E&page=9");
    await expect(items(page)).toHaveCount(themes.length);

    const hostile = '<img src=x onerror="alert(1)">';
    await open(page, `/?q=${encodeURIComponent(hostile)}`);
    await expect(search(page)).toHaveValue(hostile);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("are reached by the slash key", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "a finger taps the field");
    await open(page);
    await page.keyboard.press("/");
    await expect(search(page)).toBeFocused();
    await page.keyboard.type(first.name);
    await page.keyboard.press("Escape");
    await expect(search(page)).toHaveValue("");
  });
});

test.describe("at twice the text size", () => {
  test("lets the Filters button take the labels' place, and nothing runs off sideways", async ({ page }, { project }) => {
    await open(page);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    const bar = page.getByRole("region", { name: "Filters and arrangement" });
    await expect(bar.getByRole("button", { name: /^Filters/ })).toBeVisible();
    await expect(bar.getByRole("group", { name: "Mood" })).toBeHidden();
    // Measured against the screen: a touch screen's page grows with what runs off it, and
    // `innerWidth` with it.
    const past = (width: number) =>
      page.evaluate((width) => {
        const controls = [...document.querySelectorAll<HTMLElement>(".top-bar button, .top-bar input, .bar button, .bar input")];
        const outside = controls.filter((el) => el.offsetWidth && !el.closest("dialog") && el.getBoundingClientRect().right > width + 1);
        // What stands after the name in the top bar leaves it whole.
        const name = document.querySelector(".top-bar .type-name")!.getBoundingClientRect().right;
        const after = [...document.querySelectorAll<HTMLElement>(".top-middle > *, .top-bar .cord")];
        const covering = after.filter((el) => el.offsetWidth && el.offsetHeight && el.getBoundingClientRect().left < name);
        return { sideways: Math.max(document.documentElement.scrollWidth - width, 0), outside: outside.length, covering: covering.length };
      }, width);
    const screen = page.viewportSize()!;
    // The phone's run takes the narrowest screen too (DESIGN.md).
    for (const width of project.name === "phone" ? [screen.width, 320] : [screen.width]) {
      await page.setViewportSize({ width, height: screen.height });
      await expect.poll(() => past(width), `${width} px`).toEqual({ sideways: 0, outside: 0, covering: 0 });
    }
    // And the filters still work from the sheet.
    const sheet = await filters(page);
    await sheet.getByRole("group", { name: "Mood" }).getByRole("button", { name: titled(first.mood) }).click();
    await expect(items(page)).toHaveCount(found({ mood: first.mood }).length);
  });
});

test.describe("pick for me", () => {
  for (const motion of ["no-preference", "reduce"] as const) {
    test(`stops on a theme that matches, motion ${motion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion });
      await open(page);
      await page.getByRole("button", { name: "Pick for me" }).click();
      const picked = list(page).locator("[data-picked]");
      await expect(picked).toHaveCount(1);
      const slug = await picked.getAttribute("data-slug");
      expect(themes.map((theme) => theme.slug)).toContain(slug);
      await expect(picked.getByRole("link")).toBeFocused();
      await expect.poll(() => offMiddle(page, picked)).toBeLessThan(12);
      await expect(page.getByText(`Picked ${themes.find((theme) => theme.slug === slug)!.name}.`)).toBeAttached();
      await page.keyboard.press("ArrowRight");
      await expect(picked).toHaveCount(0);
    });
  }

  test("takes a wall to the rail, and leaves the chosen arrangement alone", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.getByRole("button", { name: "Wall" }).click();
    await page.getByRole("button", { name: "Pick for me" }).click();
    await expect(list(page).locator("[data-picked]")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Rail" })).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(page.getByRole("button", { name: "Wall" })).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("the mode", () => {
  const ground = (page: Page) =>
    page.evaluate(() => {
      const context = document.createElement("canvas").getContext("2d")!;
      context.fillStyle = getComputedStyle(document.body).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[0];
    });

  for (const [scheme, pulls] of [
    ["light", ["evening", "day", "system"]],
    ["dark", ["day", "evening", "system"]],
  ] as const) {
    test(`is changed by the cord and comes round to System, the system ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page);
      await expect(cord(page)).toHaveAccessibleName(new RegExp("^Mode: System"));
      for (const mode of pulls) {
        await cord(page).click();
        await expect(cord(page)).toHaveAccessibleName(new RegExp(`^Mode: ${titled(mode)}`));
        const dark = mode === "evening" || (mode === "system" && scheme === "dark");
        await expect.poll(() => ground(page)).toBe(dark ? 18 : 235);
        await expect(page.getByRole("banner").locator("img:visible")).toHaveAttribute("src", new RegExp(dark ? "white" : "black"));
      }
      expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBeUndefined();
    });
  }

  test("is remembered, and set before anything is painted", async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (!document.documentElement?.dataset.mode) return;
        Object.assign(window, { setBeforeBody: !document.body });
        observer.disconnect();
      }).observe(document, { attributes: true, childList: true, subtree: true });
    });
    await open(page);
    await cord(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "evening");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "evening");
    expect(await page.evaluate(() => (window as unknown as { setBeforeBody: boolean }).setBeforeBody)).toBe(true);
    await expect(cord(page)).toHaveAccessibleName(/^Mode: Evening/);
    await expect.poll(() => ground(page)).toBe(18);
  });

  test("is changed once by a long pull", async ({ page }) => {
    await open(page);
    const box = (await cord(page).boundingBox())!;
    await page.mouse.move(box.x + box.width - 16, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 16, box.y + 110, { steps: 4 });
    await page.mouse.up();
    await expect(cord(page)).toHaveAccessibleName(/^Mode: Evening/);
  });
});

test.describe("the tape measure", () => {
  const tape = (page: Page) => page.getByRole("slider", { name: "Tape measure" });
  const length = async (page: Page) => Number(await tape(page).getAttribute("aria-valuenow"));

  test("is pulled out by the arrow keys and says how far", async ({ page }) => {
    await open(page);
    await tape(page).focus();
    await page.keyboard.press("Home");
    await expect(tape(page)).toHaveAttribute("aria-valuetext", "0 pixels");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+ArrowRight");
    await expect(tape(page)).toHaveAttribute("aria-valuetext", "110 pixels");
    await page.keyboard.press("End");
    expect(await length(page)).toBe(Number(await tape(page).getAttribute("aria-valuemax")));
  });

  test("follows the pointer to its true distance, and snaps back", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "a finger pulls it below");
    await open(page);
    const origin = (await page.locator(".tape-window").boundingBox())!;
    await page.mouse.move(700, origin.y - 40);
    await expect.poll(() => length(page)).toBe(Math.round(700 - origin.x));
    await page.mouse.move(700, origin.y + 300);
    await expect.poll(() => length(page)).toBe(56);
  });

  test("lies across the screen on touch, is pulled by a finger, and goes back", async ({ page, hasTouch, viewport }) => {
    test.skip(!hasTouch, "a mouse pulls it above");
    await open(page);
    await expect.poll(() => length(page)).toBe(viewport!.width);
    const box = (await page.locator(".tape-window").boundingBox())!;
    const middle = box.y + box.height / 2;
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: middle }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: middle }] });
    await expect.poll(() => length(page)).toBe(200);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => length(page)).toBe(viewport!.width);
  });
});

test.describe("the tape's hook", () => {
  test("is taken hold of over 44 px, at the screen's edge too", async ({ page }, { project }) => {
    await open(page);
    // With a mouse the tape is pulled out to its end; on touch it lies there already, its
    // end at the screen's edge.
    if (project.name === "laptop") {
      const tape = (await page.locator(".tape-window").boundingBox())!;
      await page.mouse.move(page.viewportSize()!.width - 1, tape.y + tape.height / 2);
    }
    const reach = () =>
      page.evaluate(() => {
        const hook = document.querySelector(".tape-hook")!;
        const box = hook.getBoundingClientRect();
        let across = 0;
        for (let x = 0; x < innerWidth; x++) if (document.elementFromPoint(x + 0.5, box.top + box.height / 2) === hook) across++;
        return { across, atItsEnd: box.right >= document.querySelector(".tape-window")!.getBoundingClientRect().right - 2 };
      });
    await expect.poll(async () => (await reach()).atItsEnd).toBe(true);
    expect((await reach()).across).toBeGreaterThanOrEqual(44);
  });
});

test.describe("the let-out headline", () => {
  /** Where the first line ends, and how wide each of its letters is set. */
  const firstLine = (page: Page) =>
    page.locator("h1").evaluate((heading) => {
      const range = document.createRange();
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const letters: { right: number; top: number; stretch: number }[] = [];
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        if (!node.data.trim()) continue;
        range.selectNodeContents(node);
        const { right, top } = range.getBoundingClientRect();
        letters.push({ right, top: Math.round(top), stretch: parseFloat(getComputedStyle(node.parentElement!).fontStretch) });
      }
      const line = letters.filter((letter) => letter.top === letters[0].top);
      return { end: line[line.length - 1].right, stretches: line.map((letter) => letter.stretch), height: heading.clientHeight };
    });

  test("lets letters out near the pointer while the line keeps its length", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "there is no pointer to come near");
    await open(page);
    await page.waitForTimeout(1800); // it has fitted itself
    const rest = await firstLine(page);
    const box = (await page.locator("h1").boundingBox())!;
    await page.mouse.move(box.x + 60, box.y + 50);
    await expect.poll(async () => (await firstLine(page)).stretches[0]).toBeGreaterThan(rest.stretches[0] + 20);
    await page.waitForTimeout(900);
    const out = await firstLine(page);
    expect(Math.min(...out.stretches)).toBeLessThan(rest.stretches[0]);
    expect(Math.abs(out.end - rest.end)).toBeLessThan(8);
    expect(out.height).toBe(rest.height);
    await page.mouse.move(box.x + 60, box.y + 600);
    await expect.poll(async () => (await firstLine(page)).stretches[0]).toBe(rest.stretches[0]);
  });

  test("fits itself once on arrival, letting its letters right out", async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver((changes) => {
        const seen = window as unknown as { widest?: number };
        for (const { target } of changes) {
          const letter = target as HTMLElement;
          if (letter.closest("h1")) seen.widest = Math.max(seen.widest ?? 0, parseFloat(letter.style.fontStretch) || 0);
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
    });
    await open(page);
    await expect.poll(() => page.evaluate(() => (window as unknown as { widest?: number }).widest)).toBeGreaterThan(135);
  });

  test("gives each phrase its turn on touch, once it has arrived", async ({ page, hasTouch }) => {
    test.skip(!hasTouch, "the pointer drives it instead");
    // The turns seen, in order. The arrival runs along all three at once, and the last
    // phrase is on the longest line, so only its own turn lets the second one out while
    // the first stays nearly at rest, and only after that does the third's count.
    await page.addInitScript(() => {
      const seen = { turns: 0 };
      Object.assign(window, { seen });
      new MutationObserver(() => {
        const widest = [...document.querySelectorAll("h1 .phrase")].map((phrase) =>
          Math.max(...[...phrase.querySelectorAll<HTMLElement>("div div")].map((letter) => parseFloat(letter.style.fontStretch) || 0)),
        );
        if (widest.length < 3) return;
        const [first, second, third] = widest;
        const its = [first > 125 && third < 115, second > 125 && first < 115, third > 125 && first < 115 && second < 115];
        if (its[seen.turns]) seen.turns++;
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
    });
    await open(page);
    const turns = () => page.evaluate(() => (window as unknown as { seen: { turns: number } }).seen.turns);
    await expect.poll(turns, { timeout: 20_000 }).toBe(3);
  });

  test("keeps its name for a screen reader, and stays as it is under reduced motion", async ({ page }) => {
    await open(page);
    await page.waitForTimeout(1800);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Try it on. Alter it. Take the pattern.");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("h1 div")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText("Try it on. Alter it. Take the pattern.");
  });
});

test.describe("reduced motion", () => {
  test.use({ colorScheme: "light" });

  test("loses nothing but the movement", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    expect(await running()).toBe(0);
    // The rail moves from one panel's place to the next, at once, and nothing swings.
    const step = (await left(items(page).nth(1))) - (await left(items(page).first()));
    await page.keyboard.press("ArrowRight");
    const from = await left(items(page).first());
    await page.keyboard.press("ArrowRight");
    expect(from - (await left(items(page).first()))).toBeCloseTo(step, 0);
    expect(await list(page).locator(".sway").evaluateAll((all) => all.filter((sway) => (sway as HTMLElement).style.transform).length)).toBe(0);
    await page.getByRole("button", { name: "Wall" }).click();
    await expect(page.locator(".ghosts > .hung")).toHaveCount(0);
    await search(page).fill(first.name);
    await expect(items(page)).toHaveCount(found({ q: first.name }).length);
    await page.waitForTimeout(200);
    expect(await running()).toBe(0);
  });
});

test.describe("a fitting of the visitor's own", () => {
  const other = first.baseTones[1].id;

  test("is marked on its panel", async ({ page }) => {
    await open(page);
    await expect(link(page, first.name)).not.toContainText("Altered");
    await page.evaluate(([slug, value]) => localStorage.setItem(`rupa.fitting.${slug}`, value), [first.slug, JSON.stringify({ base: other })]);
    await page.reload();
    await expect(link(page, first.name)).toContainText("Altered");
  });

  test("is not marked for the default cut or for what cannot be read", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await open(page);
    for (const value of ["{", JSON.stringify(defaultSettings(first)), '{"base":"<img>"}']) {
      await page.evaluate(([slug, stored]) => localStorage.setItem(`rupa.fitting.${slug}`, stored), [first.slug, value]);
      await page.reload();
      await page.waitForLoadState("networkidle");
      await expect(link(page, first.name)).not.toContainText("Altered");
    }
    expect(errors).toEqual([]);
  });
});

test("says the prompts are free to use, and where the code and its licence are", async ({ page }) => {
  await open(page);
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("free to use in anything");
  await expect(footer.getByRole("link", { name: "Source on GitHub" })).toHaveAttribute("href", "https://github.com/raviloartanza/rupa");
  await expect(footer.getByRole("link", { name: "MIT licence" })).toHaveAttribute("href", /\/LICENSE$/);
});
