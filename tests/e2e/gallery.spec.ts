// The gallery (PRD, FR-01 to FR-11 and FR-26 to FR-28; DESIGN.md, Navbar and Gallery), at
// the three sizes: the served grid, the canvas that takes over, search and filters, the
// navbar, the keyboard, and the flight into a theme and back.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { collect, COUNT, front, frontBox, openBar, openCanvas, panels, report, SENTENCE, SLOW, still } from "./gallery-page";
import { DURATION } from "../../src/motion/names";

// Some of these draw a room in software.
test.describe.configure({ timeout: 150_000 });

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;
const once = (page: Page) => test.skip(!laptop(page), "the same at every size");

test.describe("as served, before any script", () => {
  test.use({ javaScriptEnabled: false });

  test("is the sentence and every theme as a link with its still", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: SENTENCE })).toBeVisible();
    await expect(page.getByText(`${COUNT} living themes. Open one, make it yours, copy the prompt.`)).toBeVisible();
    await expect(panels(page)).toHaveCount(COUNT);
    const first = panels(page).first();
    await expect(first).toHaveAttribute("href", /^\/themes\/[a-z-]+$/);
    await expect(first.locator("img")).toHaveJSProperty("complete", true);
    expect(await first.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

test("stays the grid where WebGL is drawn in software, and says why the canvas is off", async ({ page }) => {
  const errors = collect(page);
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  await expect(panels(page).first()).toBeVisible();
  await expect(page.locator(".room canvas")).toHaveCount(0);
  await openBar(page);
  await expect(page.getByRole("radio", { name: "Canvas" })).toBeDisabled();
  await expect(page.getByRole("radio", { name: "Grid" })).toBeChecked();
  expect(errors).toEqual([]);
});

// A preview that moves takes its still's place; it is no new thing for the visitor to wait
// for. Counted as one, the page's largest paint would be when the video starts.
test.describe("with previews playing in the grid", () => {
  test.use({ deviceScaleFactor: 3 });

  test("keeps a still as the largest paint", async ({ page }) => {
    await page.addInitScript(() => {
      const painted: string[] = [];
      Object.assign(window, { painted });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { element?: Element })[]) painted.push(entry.element?.tagName ?? "?");
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto("/");
    await expect(page.locator(".themes video[data-moving]").first()).toBeVisible(SLOW);
    // The entry for a paint comes a little after it.
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => (window as unknown as { painted: string[] }).painted)).not.toContain("VIDEO");
  });
});

test("has nothing serious for axe to find, in either mode", async ({ page }) => {
  once(page);
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(" ")}`)).toEqual([]);
  }
});

test("searches as it is typed, keeps the search in the address, and says how many match", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  const field = page.getByRole("searchbox", { name: "Search themes" });
  await field.fill("quire");
  await expect(panels(page)).toHaveCount(1);
  await expect(panels(page).first()).toContainText("Quire");
  await expect(page).toHaveURL(/\?q=quire$/);
  await expect(page.getByRole("status").getByText("1 theme matches.")).toBeAttached();
  await page.reload();
  await expect(field).toHaveValue("quire");
  await expect(panels(page)).toHaveCount(1);
});

test("takes nothing from the address that it does not know", async ({ page }) => {
  once(page);
  const errors = collect(page);
  let asked = false;
  page.on("dialog", (dialog) => {
    asked = true;
    void dialog.dismiss();
  });
  const words = "<img src=x onerror=alert(1)>".repeat(4);
  await page.goto(`/?q=${encodeURIComponent(words)}&kind=evil&mood=__proto__&tone=constructor`);
  await expect(page.getByText("No theme fits that yet.")).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Search themes" })).toHaveValue(words.slice(0, 60));
  await expect(page.locator("img[src='x']")).toHaveCount(0);
  await page.goto("/?kind=finance&kind=nonsense&tone=%3Cscript%3E");
  await expect(panels(page)).toHaveCount(2);
  expect(asked).toBe(false);
  expect(errors).toEqual([]);
});

test("filters by labels that count their themes, and clears them in one press", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  if (laptop(page)) await page.getByRole("button", { name: "Kind" }).click();
  await page.getByRole("button", { name: /^Finance\s*2$/ }).click();
  await expect(panels(page)).toHaveCount(2);
  await expect(page).toHaveURL(/\?kind=finance$/);
  if (laptop(page)) {
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Mood" }).click();
  }
  // No calm theme is about money: the label says so and cannot be pressed.
  await expect(page.getByRole("button", { name: /^Calm\s*0$/ })).toBeDisabled();
  if (laptop(page)) await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(panels(page)).toHaveCount(COUNT);
  await expect(page).toHaveURL(/\/$/);
});

test("says when nothing fits, and leads back", async ({ page }) => {
  await page.goto("/?q=nothing-is-called-this");
  await expect(page.getByText("No theme fits that yet.")).toBeVisible();
  await expect(panels(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(panels(page)).toHaveCount(COUNT);
  await expect(page.getByRole("searchbox", { name: "Search themes" })).toHaveValue("");
});

test("picks a theme for the visitor", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  await page.getByRole("button", { name: "Pick for me" }).click();
  await expect(page.locator("li[data-picked] > a")).toBeFocused();
});

test("marks the themes the visitor has made a look of", async ({ page }) => {
  once(page);
  await page.addInitScript(() => localStorage.setItem("rupa.look.sample-paper", "palette=chalk"));
  await page.goto("/");
  await expect(page.locator('a[data-slug="sample-paper"]')).toContainText("Yours");
  await expect(page.locator(".themes .mark")).toHaveCount(1);
});

test("explains itself in three steps", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  await page.getByRole("button", { name: "How it works" }).click();
  const sheet = page.getByRole("dialog", { name: "How it works" });
  await expect(sheet.getByRole("listitem")).toHaveCount(3);
  // The second says that there is more to a theme than its hero (FR-27).
  await expect(sheet.getByRole("listitem").nth(1)).toContainText("Every theme has a guide to its components.");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await openBar(page);
  await expect(page.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "https://piloo.site/#contacts");
  await expect(page.getByRole("link", { name: "Rupa on GitHub" })).toHaveAttribute("href", /github\.com/);
});

test("is the grid with stills where less motion is asked for, and the canvas can be chosen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    window.__rupaGraphicsCard = true;
    window.__rupaGovernor = false;
  });
  await page.goto("/");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  await openBar(page);
  await expect(page.getByRole("button", { name: "Play previews" })).toBeAttached();
  await expect(page.locator(".themes video")).toHaveCount(0);
  await page.getByRole("radio", { name: "Canvas" }).check({ force: true });
  await front(page).not.toBeNull();
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  expect(await report(page)).toMatchObject({ paused: true });
});

// PRD, FR-02: a device that saves data is sent no video before it asks.
test("fetches no preview until play is pressed on a device that saves data", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const videos: string[] = [];
  page.on("request", (request) => request.url().endsWith(".mp4") && videos.push(request.url()));
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  await openBar(page);
  await expect(page.getByRole("button", { name: "Play previews" })).toBeAttached();
  expect(videos).toEqual([]);
  await page.getByRole("button", { name: "Play previews" }).click();
  await expect.poll(() => videos.length, SLOW).toBeGreaterThan(0);
});

test("opens the canvas again as the visitor left it arranged", async ({ page }) => {
  once(page);
  const errors = await openCanvas(page);
  await openBar(page);
  await page.getByRole("radio", { name: "Grid" }).check({ force: true });
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await expect(panels(page).first()).toBeVisible();
  await expect.poll(async () => (await report(page)).asleep, SLOW).toBe(true);
  await page.reload();
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  await expect(page.locator(".room canvas")).toHaveCount(0);
  await openBar(page);
  await page.getByRole("radio", { name: "Canvas" }).check({ force: true });
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "canvas", SLOW);
  expect(errors).toEqual([]);
});

test("gives way to the grid when the graphics are lost", async ({ page }) => {
  once(page);
  await openCanvas(page);
  await page.locator(".room canvas").evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid", SLOW);
  await expect(page.locator(".room canvas")).toHaveCount(0);
  await expect(panels(page).first()).toBeVisible();
});

test.describe("the navbar", () => {
  const bar = (page: Page) => page.locator(".navbar");

  test("is open on arrival on a laptop and small elsewhere, and opens to what calls it", async ({ page }) => {
    // Every state the bar says it is in, from its first on: an open sheet may not flash by.
    await page.addInitScript(() => {
      const said: string[] = ((window as { said?: string[] }).said = []);
      new MutationObserver(() => {
        const state = document.querySelector(".navbar")?.getAttribute("data-open");
        if (state && said.at(-1) !== state) said.push(state);
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-open"] });
    });
    await page.goto("/");
    if (laptop(page)) {
      await expect(bar(page)).toHaveAttribute("data-open", "true");
      await expect(bar(page)).toHaveAttribute("data-open", "false", { timeout: 8_000 });
    } else {
      await expect(bar(page)).toHaveAttribute("data-open", "false");
      expect(await page.evaluate(() => (window as { said?: string[] }).said)).not.toContain("true");
    }
    await openBar(page);
    if (laptop(page)) {
      await page.mouse.move(700, 600);
      await expect(bar(page)).toHaveAttribute("data-open", "false");
      await page.keyboard.press("/");
      await expect(page.getByRole("searchbox", { name: "Search themes" })).toBeFocused();
      await page.mouse.move(700, 620);
      // The field holds it open.
      await page.waitForTimeout(1500);
      await expect(bar(page)).toHaveAttribute("data-open", "true");
    } else {
      // A tap beside the sheet closes it, and does no more.
      const { width, height } = page.viewportSize()!;
      await page.touchscreen.tap(width / 2, height - 60);
      await expect(bar(page)).toHaveAttribute("data-open", "false");
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test("lets what it holds leave before its shape draws in", async ({ page }) => {
    once(page);
    await page.goto("/");
    const delay = () => page.locator(".nav-capsule").evaluate((ground) => getComputedStyle(ground).transitionDelay.split(",")[0]);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
    await expect(page.locator(".navbar[data-placed]")).toBeAttached();
    expect(await delay()).toBe("0s");
    await expect(bar(page)).toHaveAttribute("data-open", "false", { timeout: 8_000 });
    expect(await delay()).toBe(`${DURATION.press}s`);
  });

  test("is reached by the keyboard when it is small", async ({ page }) => {
    once(page);
    await page.goto("/");
    await expect(bar(page)).toHaveAttribute("data-open", "false", { timeout: 8_000 });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("searchbox", { name: "Search themes" })).toBeFocused();
    await expect(bar(page)).toHaveAttribute("data-open", "true");
  });

  test("stays while a menu is open", async ({ page }) => {
    once(page);
    await page.goto("/");
    await openBar(page);
    await page.getByRole("button", { name: "Tone" }).click();
    await page.mouse.move(700, 600);
    await page.waitForTimeout(1500);
    await expect(bar(page)).toHaveAttribute("data-open", "true");
    await page.keyboard.press("Escape");
  });

  test("gives every control 44 px to touch, inside the window", async ({ page }) => {
    await page.goto("/");
    await openBar(page);
    await page.waitForTimeout(800);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".nav-full :is(a, button, input:not([type=radio]), label)")]
        .filter((control) => control.checkVisibility({ visibilityProperty: true }))
        .map((control) => ({ control: control.outerHTML.slice(0, 80), box: control.getBoundingClientRect() }))
        // A row of labels runs on to the side of a narrow sheet.
        .filter(({ control, box }) => box.height < 43.5 || box.width < 43.5 || (!control.includes("chip") && (box.left < 0 || box.right > innerWidth)))
        .map(({ control, box }) => `${control} ${box.width}x${box.height} at ${box.left}`),
    );
    expect(small).toEqual([]);
  });
});

test("goes through the themes with the arrow keys, opens one, and comes back with Escape", async ({ page }) => {
  once(page);
  const errors = await openCanvas(page);
  await front(page).toBe("sample-aurora");
  await page.keyboard.press("ArrowRight");
  await front(page).toBe("sample-paper");
  await expect(page.locator('a[data-slug="sample-paper"]')).toBeFocused();
  await still(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/themes\/sample-paper$/, SLOW);
  await expect(page.getByRole("heading", { level: 1, name: "Quire" })).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/, SLOW);
  await front(page).toBe("sample-paper");
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await expect(page.locator('a[data-slug="sample-paper"]')).toBeFocused();
  // The keyboard brought the visitor back, and is shown where it stands.
  await expect(page.locator(".room [data-ring]")).toHaveAttribute("data-shown");
  expect(errors).toEqual([]);
});

test("flies into a theme, whose page takes the playing preview, and back to what was left", async ({ page }) => {
  const errors = await openCanvas(page, { address: "/?tone=dark" });
  await still(page);
  // Whichever of the dark themes stands in front.
  const theme = (await report(page)).front!;
  await expect.poll(async () => (await report(page)).playing, SLOW).toContain(theme);
  // The element the canvas plays, to be known again on the theme's page, and what becomes
  // of it there.
  await page.evaluate((theme) => {
    const video = [...document.querySelectorAll<HTMLVideoElement>(".room video")].find((one) => one.src.includes(`/${theme}-desktop`) || one.src.includes(`/${theme}-mobile`))!;
    video.dataset.flown = "";
    const seen = window as unknown as { handed?: { paused: boolean; at: number } };
    const watch = new MutationObserver(() => {
      if (!document.querySelector('[data-testid="cover"] video[data-flown]')) return;
      watch.disconnect();
      setTimeout(() => (seen.handed = { paused: video.paused, at: video.currentTime }), 0);
    });
    watch.observe(document.body, { subtree: true, childList: true });
  }, theme);
  const place = (await report(page)).place;
  // An open sheet would take the press for itself.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  // Where the panel stands: gathered in columns, none need be in the very middle.
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`/themes/${theme}$`), SLOW);
  await expect.poll(() => page.evaluate(() => (window as unknown as { handed?: { paused: boolean } }).handed?.paused), SLOW).toBe(false);
  await expect.poll(async () => (await report(page)).asleep, SLOW).toBe(true);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/\?tone=dark$/, SLOW);
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await still(page);
  const back = await report(page);
  expect(back).toMatchObject({ asleep: false, front: theme });
  expect(back.place.column).toBeCloseTo(place.column, 2);
  expect(back.place.row).toBeCloseTo(place.row, 2);
  expect(back.matches).not.toBeNull();
  // The focus is back on the panel, and a visitor who pointed is shown no ring around it.
  await expect(page.locator(`a[data-slug="${theme}"]`)).toBeFocused();
  await expect(page.locator(".room [data-ring]")).not.toHaveAttribute("data-shown");
  expect(errors).toEqual([]);
});

// The browser's own way back is no key press and no press on the page: the focus it puts on
// the panel would be ringed, on a phone too.
test("shows a visitor who pointed no ring after the browser's way back", async ({ page }) => {
  await openCanvas(page);
  await still(page);
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", SLOW);
  const box = await frontBox(page);
  await page.mouse.click(box.left + box.width / 2, box.top + box.height / 2);
  await expect(page).toHaveURL(/\/themes\/sample-aurora$/, SLOW);
  await expect.poll(async () => (await report(page)).asleep, SLOW).toBe(true);
  await page.goBack();
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  await expect(page.locator('a[data-slug="sample-aurora"]')).toBeFocused();
  await expect(page.locator(".room [data-ring]")).not.toHaveAttribute("data-shown");
});

test("builds the canvas on the way back from a page that was opened by its address", async ({ page }) => {
  once(page);
  const errors = collect(page);
  await page.addInitScript(() => {
    window.__rupaGraphicsCard = true;
    window.__rupaGovernor = false;
    localStorage.setItem("rupa.seen", "1");
  });
  await page.goto("/themes/sample-toy");
  await expect(page.locator(".room canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/$/, SLOW);
  await front(page).toBe("sample-toy");
  await expect.poll(async () => (await report(page)).inside, SLOW).toBe(0);
  expect(errors).toEqual([]);
});

test("goes from the grid into a theme and back to the same search", async ({ page }) => {
  await page.goto("/?kind=finance");
  await expect(page.locator(".gallery")).toHaveAttribute("data-view", "grid");
  // On a tablet and a phone the sheet is open on arrival, and takes a press beside it.
  await expect(page.locator(".navbar")).toHaveAttribute("data-open", "false", { timeout: 15_000 });
  await panels(page).filter({ hasText: "Bop Bank" }).click();
  await expect(page).toHaveURL(/\/themes\/sample-toy$/);
  await page.getByRole("link", { name: "Back to the gallery" }).click();
  await expect(page).toHaveURL(/\/\?kind=finance$/);
  await expect(panels(page)).toHaveCount(2);
});
