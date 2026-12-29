// The journey that matters, in the engines Rupa is not built in (PRD, NFR-07). CI runs this
// file in Firefox and in WebKit, laptop and phone, beside the three Chromium sizes, which
// run it with the rest.
import { expect, test, type Locator } from "@playwright/test";
import { pagesOfTheme, themes } from "../../src/themes";
import { found as modules } from "../../src/themes/modules.gen";
import { theme as fixture } from "../fixtures/theme/theme";
import { toPage } from "./dock-page";
import { ready, withGraphics } from "./frame-page";
import { openBar, SLOW, up } from "./gallery-page";

test("opens the gallery without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

// The way in goes by a dark over the whole window (docs/ARCHITECTURE.md, Flight): in every engine
// the theme's page comes out of it, the window's size, and goes back with nothing left over.
test("goes into a theme from its panel in the gallery, and back", async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const [{ slug }] = themes;
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", /^(grid|canvas)$/, SLOW);
  // By the keyboard, which reaches a panel on the canvas and on the flat page alike.
  await page.locator(`a[data-slug="${slug}"]`).press("Enter");
  await expect(page).toHaveURL(new RegExp(`/themes/${slug}$`), SLOW);
  await expect(page.locator(".carrier")).toHaveAttribute("data-state", "full", SLOW);
  await up(page, 60_000);
  expect(await page.locator(".carrier iframe").boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await expect(page.locator(".carrier[data-state]")).toHaveCount(0, SLOW);
  await expect(page.locator(".veil")).toBeHidden(SLOW);
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-flying", /.*/, SLOW);
  expect(errors).toEqual([]);
});

test("opens a theme, changes its palette, and gives its prompt", async ({ page, context, browserName }) => {
  // These engines draw without a graphics card in CI, and slowly.
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/themes/fixture");
  const inside = page.frameLocator("iframe");
  await expect(inside.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });

  const dock = page.getByRole("group", { name: "Theme dock" });
  const narrow = page.viewportSize()!.width < 600;
  if (narrow) await dock.getByRole("button", { name: /^Palette/ }).click();
  await page.getByRole("radio", { name: "Night", exact: true }).check();
  if (narrow) await page.keyboard.press("Escape");
  await expect.poll(() => inside.locator("html").evaluate((root) => getComputedStyle(root).getPropertyValue("--scheme").trim())).toBe("dark");

  // An engine that refuses the clipboard gets the prompt in a sheet, to copy by hand.
  await dock.getByRole("button", { name: "Copy prompt" }).click();
  const sheet = page.getByRole("dialog", { name: "Copy it by hand" });
  await expect(page.getByRole("status").getByText("Paste it into your coding agent").or(sheet)).toBeVisible();
  if (await sheet.isVisible()) await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
});

for (const { slug, name } of [fixture, ...themes]) {
  for (const at of slug === fixture.slug ? (["landing", "dashboard", "docs"] as const) : pagesOfTheme(slug)) {
    test(`draws the ${at} page of ${name} without an error`, async ({ page }) => {
      test.slow();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(at === "landing" ? `/frame/${slug}` : `/frame/${slug}/${at}`);
      await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
}

// Object Stage's controls move by features the engines have in different measure: whatever of it
// an engine can animate, each control has to end where it says.
test("works the controls of Object Stage", async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/frame/object-stage/docs");
  await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  const room = (part: string) => page.locator(`#guide-${part} > .room-stage`);

  for (const [part, choice] of [["segmented", ".segment:nth-child(3)"], ["tabs", "[role=tab]:nth-child(3)"], ["navigation", ".place:nth-child(4)"]]) {
    const chosen = room(part).locator(choice);
    await chosen.click();
    const off = () =>
      chosen.evaluate((element) => {
        const mark = element.parentElement!.querySelector(".mark")!.getBoundingClientRect(), box = element.getBoundingClientRect();
        return Math.abs(mark.left - box.left) + Math.abs(mark.width - box.width);
      });
    await expect.poll(off, part).toBeLessThan(3);
  }

  const summary = room("menu").locator("summary"), list = room("menu").locator(".menu-list");
  await summary.click(); // the presses above shut it
  await expect(list).toHaveCSS("opacity", "1");
  await summary.click();
  await expect(list).toHaveCSS("opacity", "0");
  await expect(list).toBeHidden();

  const over = room("dialog").locator("dialog:modal");
  await room("dialog").locator("[data-open]").click();
  await expect(over).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(over).toHaveCount(0);
  await expect(room("dialog").locator("dialog")).toBeVisible();
  await expect(page.locator("dialog[data-leaving]")).toHaveCount(0);

  const second = room("accordion").locator("details").nth(1);
  const unfolded = () => second.evaluate((details: HTMLElement) => details.offsetHeight - details.querySelector("summary")!.offsetHeight);
  await second.locator("summary").click();
  // Open to the full, by its own movement and no fixed wait: that is made a frame after the press,
  // and a frame of an engine without a graphics card can outlast it. A press on a fold that has not
  // moved yet finds it still shut, with nothing to keep the words over.
  await second.evaluate(async (details) => {
    await new Promise(requestAnimationFrame);
    await Promise.all(details.getAnimations().map((flight) => flight.finished));
  });
  await expect.poll(unfolded).toBeGreaterThan(20);
  // Its words stay in sight until the fold is all but shut: how much of it is left when they are first gone.
  const bare = await second.evaluate(
    (details: HTMLElement) =>
      new Promise<number>((done) => {
        const summary = details.querySelector("summary")!, words = summary.nextElementSibling!;
        const left = () => details.offsetHeight - summary.offsetHeight, whole = left();
        let frames = 0;
        const look = () => {
          if (getComputedStyle(words).visibility === "hidden") done(left() / whole);
          else if (++frames < 200) requestAnimationFrame(look);
          else done(1);
        };
        summary.click();
        requestAnimationFrame(look);
      }),
  );
  expect(bare).toBeLessThan(0.1);
  await expect.poll(unfolded).toBeLessThan(3);

  const message = room("message").locator(".message").nth(1);
  await message.locator("[data-dismiss]").click();
  await expect(message).toBeHidden();

  await room("table").locator("th:nth-child(2) .sort").click();
  await expect(room("table").locator("tbody tr").first()).toContainText("Cone");
  expect(errors).toEqual([]);
});

// The way to a room, frame by frame: what is read may only move one way, to where it is going,
// and must then stay (on a phone it trembled). The places go to the log, for each engine.
test("goes from room to room of Object Stage without the page trembling", async ({ page }) => {
  test.slow();
  await page.goto("/frame/object-stage/docs");
  await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  const seen = await page.evaluate(async () => {
    /** Frame by frame, where the room asked for stands, until the page has been still for half a second. */
    const nav = document.querySelector(".guide-contents")!;
    // The contents are there once the guide fills the window, and stay there.
    scrollTo({ top: scrollY + document.getElementById("guide")!.getBoundingClientRect().top, behavior: "instant" });
    const stood = new Set<number>();
    const way = (id: string) =>
      new Promise<number[]>((done) => {
        const target = document.getElementById(id)!;
        const tops: number[] = [];
        let still = 0, last = performance.now();
        const look = (now: number) => {
          const top = Math.round(target.getBoundingClientRect().top);
          still = top === tops.at(-1) ? still + (now - last) : 0;
          last = now;
          tops.push(top);
          stood.add(Math.round(nav.getBoundingClientRect().top));
          if (still < 500 || tops.length < 30) requestAnimationFrame(look);
          else done(tops);
        };
        document.querySelector<HTMLElement>(`.guide-contents a[href="#${id}"]`)!.click();
        requestAnimationFrame(look);
      });
    await way("guide-button");
    stood.clear();
    return { down: await way("guide-card"), up: await way("guide-button"), transitions: "startViewTransition" in document, stood: [...stood] };
  });
  expect(seen.stood, "where the contents stood, frame by frame").toHaveLength(1);
  for (const leg of ["down", "up"] as const) {
    const tops = seen[leg];
    const places = tops.filter((top, at) => top !== tops[at - 1]);
    console.log(`way ${leg} (view transitions: ${seen.transitions}), the room's top over ${tops.length} frames: ${places.join(" ")}`);
    expect(Math.abs(tops.at(-1)!), leg).toBeLessThan(100);
  }
});

// The guide is come to by the dock's word and moved through by its contents inside the theme's
// page, by a finger where the engine has one: on an iPhone, for one, it was not (26 December).
test("goes through the guide inside the theme's page", async ({ page, hasTouch }) => {
  test.slow();
  if (hasTouch) await page.setViewportSize({ width: 428, height: 926 });
  await page.goto("/themes/kinetic-type");
  const inside = page.frameLocator("iframe");
  await expect(inside.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  const press = (one: Locator) => (hasTouch ? one.tap() : one.click());
  /** How far a room stands from where the way leaves it. */
  const off = (id: string) =>
    inside.locator(`#${id}`).evaluate((room) => Math.abs(room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop)));

  await press(page.getByRole("navigation", { name: "Pages of the theme" }).getByRole("link", { name: "Docs" }));
  await expect(page).toHaveURL(/\/themes\/kinetic-type\/docs$/);
  await expect.poll(() => off("guide"), { timeout: 30_000 }).toBeLessThan(4);
  const entry = inside.locator(".guide-contents-group[data-current] a").nth(2);
  const id = (await entry.getAttribute("href"))!.slice(1);
  await press(entry);
  await expect.poll(() => off(id)).toBeLessThan(4);
});

// The gallery's small sheet and its menus, "How it works" among them, by a finger at a phone's size, in
// every engine: each opens inside the window and closes again. A picture of each stands with
// the test's results.
test("opens and closes the gallery's sheet and menus by a finger", async ({ page, hasTouch }, info) => {
  test.skip(!hasTouch || page.viewportSize()!.width > 600, "a phone's own layout");
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const bar = page.locator(".navbar");
  const picture = async (label: string) => {
    await page.waitForTimeout(700);
    await info.attach(label, { body: await page.screenshot({ path: info.outputPath(`${label}.png`) }), contentType: "image/png" });
  };
  /** Open, and all of it within the window. */
  const inside = async (selector: string) => {
    await expect(page.locator(selector)).toBeVisible();
    await expect
      .poll(() =>
        page.locator(selector).evaluate((element) => {
          const box = element.getBoundingClientRect();
          return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight + 1;
        }),
      )
      .toBe(true);
  };

  await expect(bar).toHaveAttribute("data-open", "false");
  await page.locator(".nav-small").tap();
  await expect(bar).toHaveAttribute("data-open", "true");
  await picture("sheet-open");

  for (const [name, menu] of [["Kind", "#filter-kind"], ["Mood", "#filter-mood"], ["Tone", "#filter-tone"], ["How it works", "#how-menu"], ["Mode", "#mode-menu"]]) {
    const button = bar.getByRole("button", { name, exact: true });
    await button.tap();
    await inside(menu);
    await picture(`${name}-open`);
    await button.tap();
    await expect(page.locator(menu)).toBeHidden();
    await picture(`${name}-closed`);
    await expect(bar).toHaveAttribute("data-open", "true");
  }

  expect(errors).toEqual([]);
});

// The icons' names, "How it works" with its drawings, and the footer's glass over the page, in
// every engine (DESIGN.md, Tooltip, How it works, and Footer). A picture of each stands with
// the test's results.
test("says an icon's name, moves the drawings of How it works, and blurs behind its footer", async ({ page, hasTouch }, info) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await openBar(page);
  const bar = page.locator(".navbar");
  const picture = async (label: string) => {
    await page.waitForTimeout(700);
    await info.attach(label, { body: await page.screenshot({ path: info.outputPath(`${label}.png`) }), contentType: "image/png" });
  };

  // A pointer's name of an icon: 10 px on each side of its words, and an edge of 1.
  if (page.viewportSize()!.width >= 1024) {
    const icon = bar.getByRole("button", { name: "Pick for me", exact: true });
    await icon.hover();
    await expect.poll(() => icon.evaluate((element) => getComputedStyle(element, "::after").opacity)).toBe("1");
    const beside = await icon.evaluate((element) => {
      const style = getComputedStyle(element, "::after");
      const measure = document.createElement("canvas").getContext("2d")!;
      measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      return parseFloat(style.width) - measure.measureText(element.getAttribute("data-tip")!).width;
    });
    expect(Math.abs(beside - 22)).toBeLessThan(4);
    await picture("name");
  }

  const how = bar.getByRole("button", { name: "How it works" });
  await (hasTouch ? how.tap() : how.click());
  const menu = page.locator("#how-menu");
  await expect(menu.getByRole("listitem")).toHaveCount(3);
  await expect
    .poll(() => menu.evaluate((element) => element.querySelector("ol")!.getAnimations({ subtree: true }).filter((one) => one.playState === "running").length))
    .toBeGreaterThan(6);
  await expect(menu).toBeInViewport({ ratio: 1 });
  await picture("how-it-works");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  // Over a panel of the flat page, where that is what stands.
  await page.evaluate(() => {
    const panel = document.querySelector(".themes .picture-box");
    const foot = document.querySelector(".foot");
    if (panel && foot) scrollBy({ top: panel.getBoundingClientRect().top + 40 - foot.getBoundingClientRect().top, behavior: "instant" });
  });
  const footer = page.getByRole("contentinfo");
  await expect(footer).toBeInViewport({ ratio: 1 });
  expect(await footer.evaluate((element) => getComputedStyle(element).backdropFilter || getComputedStyle(element).getPropertyValue("-webkit-backdrop-filter"))).toContain("blur");
  await picture("footer");
  expect(errors).toEqual([]);
});

// Liquid Glass draws its panes on a canvas that scrolls with the page, so that the glass never lags
// its element, not even in a frame for which no script ran: with the page's timers and frames held,
// a drawn pane and its element stay at the same place through a scroll.
test("keeps a drawn pane of Liquid Glass with its element while no script runs", async ({ page }) => {
  test.slow();
  await withGraphics(page);
  await page.clock.install();
  await page.goto("/frame/liquid-glass?settled");
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "no WebGL 2 here, so nothing is drawn");
  await ready(page);
  const pane = page.locator(".drop-body[data-lens]");
  await expect(pane).toBeAttached({ timeout: 60_000 });
  await page.clock.pauseAt(Date.now() + 3_600_000);
  const apart = () =>
    page.evaluate(() => {
      const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().top;
      return { pane: top(".drop-body"), canvas: top("[data-scene] canvas") };
    });
  const before = await apart();
  await page.evaluate(() => window.scrollBy({ top: 150, behavior: "instant" }));
  const after = await apart();
  expect(before.pane - after.pane).toBeCloseTo(150, 0);
  expect(before.canvas - after.canvas).toBeCloseTo(150, 0);
});

// With no loop running, the canvas draws when something moves or changes. A pane that a jump brings
// near after the scroll has been heard is drawn all the same.
test("draws a Liquid Glass pane that a jump brings near while nothing moves", async ({ page }) => {
  test.slow();
  await withGraphics(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/frame/liquid-glass/docs?settled");
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "no WebGL 2 here, so nothing is drawn");
  await ready(page);
  await expect(page.locator('[data-page="docs"] [data-scene] canvas')).toBeAttached({ timeout: 60_000 });
  // The page comes to rest first: what still arrives after ready, the typefaces among it, redraws by itself.
  await page.waitForTimeout(4000);
  // And each jump is read at rest, once a mark left by the draw of the scroll itself has gone.
  for (const room of ["dialog", "button", "dialog"]) {
    await page.evaluate((room) => document.querySelector(`#guide-${room} .room-stage`)!.scrollIntoView({ behavior: "instant", block: "center" }), room);
    await page.waitForTimeout(1500);
    await expect(page.locator(`#guide-${room} .room-stage [data-glass]`).first()).toHaveAttribute("data-lens", "", { timeout: 30_000 });
  }
});

// The opening is not spent behind the dark over a theme being entered: framed, Liquid Glass's drop
// waits to gather until the page that holds it says it is seen.
test("begins Liquid Glass's opening when it is told it is seen", async ({ page }) => {
  test.slow();
  // Without the scene. A scene says when there is light and takes the frames: WebKit on a runner
  // draws it in software, seconds a frame, and the gathering moves a twentieth of a second a
  // frame at the most.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith("webgl") ? null : (get as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof get;
  });
  await page.goto("/");
  await page.evaluate(() => {
    const said: unknown[] = [];
    Object.assign(window, { said });
    window.addEventListener("message", (event) => said.push(event.data));
    const iframe = document.body.appendChild(document.createElement("iframe"));
    iframe.dataset.probe = "";
    iframe.style.cssText = "position:fixed;inset:0;z-index:1000;width:100%;height:100%;border:0";
    iframe.src = "/frame/liquid-glass";
  });
  const said = () => page.evaluate(() => (window as unknown as { said: { type: string }[] }).said.map((message) => message.type));
  const tell = (type: string) => page.evaluate((type) => document.querySelector<HTMLIFrameElement>("iframe[data-probe]")!.contentWindow!.postMessage({ type }, location.origin), type);
  await expect.poll(said, { timeout: 60_000 }).toContain("rupa:words");
  await tell("rupa:go");
  await expect.poll(said, { timeout: 60_000 }).toContain("rupa:ready");
  const drop = page.frameLocator("iframe[data-probe]").locator("[data-drop]");
  await page.waitForTimeout(2000);
  await expect(drop, "gathered before anyone looks").toHaveAttribute("data-gathering", "");
  await tell("rupa:open");
  await expect(drop).not.toHaveAttribute("data-gathering", "", { timeout: 30_000 });
});

// Two of Liquid Glass's smallest places: a tablet's guide, whose stage is no wider than a phone's, and
// the closed drop of a small phone under a song whose title takes two lines.
test("cuts no choice of Liquid Glass on a tablet, and lays no long title over its progress", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/frame/liquid-glass/docs?settled");
  await ready(page);
  const choices = page.locator("#guide-segmented .room-stage");
  await choices.scrollIntoViewIfNeeded();
  await expect(choices.locator(".segments")).toBeVisible();
  expect(await choices.evaluate((stage) => [...stage.querySelectorAll("*")].filter((one) => getComputedStyle(one).textOverflow === "ellipsis" && one.scrollWidth > one.clientWidth + 1).length)).toBe(0);
  await page.goto("/frame/liquid-glass?settled");
  await ready(page);
  for (const size of [{ width: 320, height: 568 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(size);
    await page.evaluate(() => {
      const title = document.querySelector(".drop-title")!;
      title.textContent = "Glasshouse Rain";
      document.querySelector<HTMLElement>(".titles")!.style.setProperty("--letters", String(title.textContent.length));
      window.dispatchEvent(new Event("resize"));
    });
    const room = () => page.evaluate(() => document.querySelector(".drop .vein")!.getBoundingClientRect().top - document.querySelector(".drop-subtitle")!.getBoundingClientRect().bottom);
    await expect.poll(room).toBeGreaterThan(0);
  }
});

test("begins the search of Liquid Glass's library on its heading's left edge", async ({ page }) => {
  await page.goto("/frame/liquid-glass?settled");
  await ready(page);
  const apart = () =>
    page.evaluate(() => {
      const left = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().left;
      return Math.abs(left("#library > .search") - left("#library > h2"));
    });
  await expect.poll(apart).toBeLessThan(1);
});

// docs/ARCHITECTURE.md, A theme: a page that is left gives its scene up, and the graphics context
// goes with it. One that is only left to the browser to clear away stays with all it holds, one
// more for every way there and back, and Safari on iOS ends a page that holds too much.
for (const { slug, name } of themes.filter((one) => modules[one.slug].scene)) {
  test(`holds no graphics context of a page of ${name} that was left`, async ({ page }, info) => {
    // The size does not matter here, and these engines build a scene by the processor.
    test.skip(!["laptop", "firefox", "webkit"].includes(info.project.name), "once in each engine");
    test.setTimeout(600_000);
    await page.setViewportSize({ width: 700, height: 600 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await withGraphics(page);
    await page.addInitScript(() => {
      // Held here, so that the browser cannot clear one away before it is counted.
      const made = new Set<WebGLRenderingContext>();
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...asked: Parameters<typeof get>) {
        const context = get.apply(this, asked);
        if (context && String(asked[0]).startsWith("webgl")) made.add(context as WebGLRenderingContext);
        return context;
      } as typeof get;
      Object.assign(window, { liveContexts: () => [...made].filter((context) => !context.isContextLost()).length });
    });
    await page.goto(`/themes/${slug}`);
    // Firefox in CI draws no WebGL 2 at all: no scene starts there, and there is nothing to count.
    // Asked of the gallery's own window, whose contexts are not the frame's.
    const drawsGraphics = await page.evaluate(() => {
      const context = document.createElement("canvas").getContext("webgl2");
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      return !!context;
    });
    test.skip(!drawsGraphics, "this engine draws no WebGL 2 here, so no scene starts");
    const frame = (await (await page.waitForSelector("iframe")).contentFrame())!;
    await ready(frame);
    const live = () => frame.evaluate(() => (window as unknown as { liveContexts(): number }).liveContexts());
    const drawn = frame.locator('[data-page="landing"] [data-scene] canvas');
    await expect(drawn).toBeAttached({ timeout: 180_000 });
    // Once a way has ended, the page in view is the only one that stands.
    const ended = async (left: string) => {
      await expect(frame.locator(`[data-page="${left}"]`)).toBeHidden({ timeout: 60_000 });
      await expect(frame.locator("html[data-moving]")).toHaveCount(0, { timeout: 60_000 });
    };
    // A page with a scene holds one context, that of its canvas; a page without holds none.
    const owed = async (at: string) => (await live()) - (await frame.locator(`[data-page="${at}"] [data-scene] canvas`).count());
    // Ten ways there and back, or as many as a minute holds: one says what is left behind, and
    // the others that nothing gathers.
    const counted: number[] = [];
    const began = Date.now();
    for (let way = 1; way <= 10 && (way === 1 || Date.now() - began < 60_000); way++) {
      await toPage(page, "Docs");
      await ended("landing");
      await expect.poll(() => owed("docs"), { message: `left behind on the docs, way ${way}; before it: ${counted}`, timeout: 60_000 }).toBe(0);
      counted.push(await live());
      await toPage(page, "Landing");
      await ended("docs");
      await expect(drawn).toBeAttached({ timeout: 180_000 });
      await expect.poll(() => owed("landing"), { message: `left behind on the landing page, way ${way}`, timeout: 60_000 }).toBe(0);
    }
    console.log(`${name} in ${info.project.name}: contexts alive on the docs after each of ${counted.length} ways: ${counted.join(" ")}`);
  });
}
