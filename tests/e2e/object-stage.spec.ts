// Object Stage's own page: what the visitor does with the lamp, and what the page answers.
// No graphics card is claimed, so the still stands where the scene would and this is quick.
import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { readValues, setValues } from "../../scripts/loop.mts";
import { theme } from "../../src/themes/object-stage/theme";
import { ready, withGraphics } from "./frame-page";
import { SIZES } from "./screen-sizes";

/** The first screen, and the large example of a component: the guide says the same words again. */
const hero = (page: Page) => page.locator(".step-first");
const example = (page: Page, part: string) => page.locator(`#guide-${part} > .room-stage`);

test.beforeEach(async ({ page }) => {
  await page.goto("/frame/object-stage");
  await ready(page);
});

/** The theme's docs, where its guide and the large examples of its components are. */
const docs = async (page: Page, query = "") => {
  await page.goto(`/frame/object-stage/docs${query}`);
  await ready(page);
};

test("dims the page with the lamp, down to one line of text", async ({ page }) => {
  const root = page.locator("html");
  const level = () => root.evaluate((element) => element.style.getPropertyValue("--level"));
  const light = hero(page).getByRole("slider", { name: "Light" });

  await light.fill("15");
  await expect(hero(page).locator("[data-shown]")).toHaveText("15%");
  // The slider of the guide is the same dial.
  await expect(example(page, "slider").locator("[data-shown]")).toHaveText("15%");
  expect(await level()).toBe("0.15");
  await expect(root).not.toHaveAttribute("data-ember", /.*/);

  await light.fill("0");
  expect(await level()).toBe("0");
  await expect(root).toHaveAttribute("data-ember", "");
});

/** The room between the lowest ink of the name and the highest ink of the line under it, as
    the faces in use draw them: a letter's foot hangs below its box. */
const clearance = () =>
  (async () => {
    const pen = document.createElement("canvas").getContext("2d")!;
    const ink = async (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector)!;
      const style = getComputedStyle(element);
      // The first family alone: a stand-in named after it is a face of this device.
      await document.fonts.load(`${style.fontWeight} 16px ${style.fontFamily.split(",")[0]}`, element.textContent!);
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const mark = document.createElement("span");
      element.prepend(mark);
      mark.style.cssText = "display:inline-block;vertical-align:baseline";
      const base = mark.getBoundingClientRect().bottom;
      mark.remove();
      const metrics = pen.measureText(element.textContent!);
      return { top: base - metrics.actualBoundingBoxAscent, bottom: base + metrics.actualBoundingBoxDescent };
    };
    await new Promise(requestAnimationFrame);
    const name = await ink(".step-first .name");
    // A short upright phone has no room for the line: there the panel is what follows the name.
    const next = [...document.querySelectorAll<HTMLElement>(".step-first .say > *")].find((one) => one.offsetHeight)!;
    return (next.tagName === "P" ? (await ink(".step-first .say > p")).top : next.getBoundingClientRect().top) - name.bottom;
  })();

// Every pair of typefaces has a descender of its own, and the hero three shapes: wide, low,
// and upright.
for (const pair of theme.pairs) {
  test(`keeps the foot of the name's p off the line under it, in ${pair.name}`, async ({ page }, info) => {
    test.skip(info.project.name !== "laptop", "the windows are set here");
    await page.goto(`/frame/object-stage?pair=${pair.id}`);
    await ready(page);
    const near: string[] = [];
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      const clear = await page.evaluate(clearance);
      if (clear < 4) near.push(`${width}x${height}: ${clear.toFixed(1)}`);
    }
    expect(near).toEqual([]);
  });
}

// The scene frames the lamp's base a twentieth up from the stage's lower edge, where the dock
// of the theme's page floats: the stage ends above it, in a wide window of any height.
test("ends the stage above what floats over the window's lower edge", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the windows are set here");
  const under = () => page.locator(".view .stage").evaluate((stage) => innerHeight - stage.getBoundingClientRect().bottom);
  for (const [width, height] of [[1536, 695], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.locator("html").evaluate((root) => root.style.removeProperty("--room-below"));
    expect(await under(), `${width}px wide, alone`).toBe(0);
    await page.locator("html").evaluate((root) => root.style.setProperty("--room-below", "88px"));
    expect(await under(), `${width}px wide, under a dock`).toBe(66);
  }
});

// The drawing's pool of light reaches past the drawing's own box, and fades out there.
test("cuts no edge into the drawn pool of light", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the window is set here");
  await page.setViewportSize({ width: 1440, height: 900 });
  const box = (await page.locator(".still > svg").boundingBox())!;
  // The pool's middle stands 80 of the drawing's 720 above its lower edge.
  const y = box.y + box.height - (80 / 720) * box.height;
  const row = await page.screenshot({ clip: { x: box.x + box.width - 3, y, width: 6, height: 1 } });
  const { data, info: pixels } = await sharp(row).raw().toBuffer({ resolveWithObject: true });
  const step = [0, 1, 2].map((channel) => Math.abs(data[channel] - data[(pixels.width - 1) * pixels.channels + channel]));
  expect(Math.max(...step)).toBeLessThan(4);
});

// The recorder moves these as the loop has them: a value the page did not take up would
// record a lamp that stands still.
test("dims and turns by its preview's loop as by its own dial", async ({ page }) => {
  const { values } = theme.loop;
  const starts = await page.evaluate(readValues, values);
  const set = (to: number[]) => page.evaluate(setValues, [values, to] as [typeof values, number[]]);

  await set(values.map(({ to }) => to));
  await expect(hero(page).locator("[data-shown]")).toHaveText("25%");
  expect(await page.locator("html").evaluate((root) => root.style.getPropertyValue("--level"))).toBe("0.25");
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-turn", "0.45");

  await set(starts);
  await expect(hero(page).locator("[data-shown]")).toHaveText("70%");
  await expect(page.locator("[data-scene]")).toHaveAttribute("data-turn", "0");
});

// A filter over a scene that moves is worked out anew on every frame.
test("lays no filter over the scene behind its words", async ({ page }) => {
  const filters = await page.locator(".story :is(.name, .say)").evaluateAll((words) => words.map((each) => getComputedStyle(each, "::before").filter));
  expect(filters.length).toBeGreaterThan(3);
  expect(filters.filter((filter) => filter !== "none")).toEqual([]);
});

// The right of a wide screen is the lamp's, its foot included.
test("keeps the panel off the lamp on a screen not much wider than tall", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const right = await hero(page).locator(".config").evaluate((panel) => panel.getBoundingClientRect().right);
  expect(right).toBeLessThan(1024 * 0.56);
});

test("keeps the name and the main button in the first screen on short and lying phones", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the windows are set here");
  for (const [width, height] of [[320, 568], [667, 375], [844, 390], [640, 360]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const size = `${width}x${height}`;
    await expect(hero(page).locator("[data-add]"), size).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { level: 1 }), size).toBeInViewport({ ratio: 1 });
  }
});

test("is no wider than a narrow window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("follows the choice of finish and shade, into the price, the still, and the bag", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await hero(page).getByRole("button", { name: "Blackened", exact: true }).click();
  await hero(page).getByRole("button", { name: "Globe", exact: true }).click();
  await expect(page.locator("[data-total]")).toHaveText("€480");
  await expect(page.locator('[data-still-shade="globe"]')).toHaveCSS("display", "inline");
  await expect(page.locator('[data-still-shade="dome"]')).toHaveCSS("display", "none");

  await hero(page).getByRole("button", { name: "Put it in the bag" }).click();
  const bag = page.getByRole("dialog", { name: "Your bag" });
  await expect(bag).toContainText("Blackened, globe shade");
  await expect(bag).toContainText("€480");
  await expect(page.locator("[data-count]")).toHaveText("1");
  await bag.getByRole("button", { name: "Keep looking" }).click();
  await expect(bag).toBeHidden();

  // Put away while the price still runs, it goes in at what was chosen.
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.step-first [data-shade="dome"]')!.click();
    document.querySelector<HTMLElement>(".step-first [data-add]")!.click();
  });
  await expect(bag.getByRole("listitem").last()).toContainText("€440");
  expect(errors).toEqual([]);
});

test("works its examples: tabs by the arrow keys, a ledger by its headings, a dialog and a menu by Escape", async ({ page }) => {
  await docs(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const tabs = example(page, "tabs");
  await tabs.getByRole("tab", { name: "Measures" }).focus();
  await page.keyboard.press("ArrowRight");
  const care = tabs.getByRole("tab", { name: "Care" });
  await expect(care).toBeFocused();
  await expect(care).toHaveAttribute("aria-selected", "true");
  await expect(tabs.getByRole("tabpanel", { name: "Care" })).toBeVisible();

  const ledger = example(page, "table");
  const shades = () => ledger.locator("tbody td:nth-child(2)").allTextContents();
  await ledger.getByRole("button", { name: "Shade" }).click();
  expect(await shades()).toEqual(["Cone", "Dome", "Globe"]);
  await ledger.getByRole("button", { name: "Shade" }).click();
  expect(await shades()).toEqual(["Globe", "Dome", "Cone"]);
  await expect(ledger.locator("th:nth-child(2)")).toHaveAttribute("aria-sort", "descending");

  const opener = example(page, "dialog").getByRole("button", { name: "Open it over the page" });
  await opener.click();
  await expect(example(page, "dialog").locator("dialog:modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  // Put away, it stands in the page again, so the room is never left with its opener alone.
  await expect(example(page, "dialog").locator("dialog:modal")).toHaveCount(0);
  await expect(example(page, "dialog").locator("dialog")).toBeVisible();

  const menu = example(page, "menu").locator("details");
  await menu.locator("summary").focus();
  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveAttribute("open", /.*/);
  expect(errors).toEqual([]);
});

/** The relative luminance of a colour in sRGB, and the contrast of two (WCAG 2.2). */
const luminance = (colour: ArrayLike<number>) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const value = colour[i] / 255;
    return sum + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }, 0);
const ratio = (one: ArrayLike<number>, other: ArrayLike<number>) => {
  const [low, high] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
};

/** How many pixels of two pictures of one size differ so that an eye finds them. */
async function changed(one: Buffer, other: Buffer) {
  const [a, b] = await Promise.all([one, other].map((picture) => sharp(picture).removeAlpha().raw().toBuffer()));
  let pixels = 0;
  for (let at = 0; at < Math.min(a.length, b.length); at += 3) {
    if (ratio(a.subarray(at, at + 3), b.subarray(at, at + 3)) > 1.4) pixels++;
  }
  return pixels;
}

// Whatever glows goes out with the lamp; the pointer is still answered.
test("answers the pointer with the lamp off", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a pointer that hovers");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const silent: string[] = [];
  for (const selector of [
    ".bar .button",
    "#guide-list > .room-stage .entry:not([aria-current])",
    "#guide-table > .room-stage tbody tr:not([aria-current])",
    "#guide-tooltip > .room-stage .round",
  ]) {
    if (selector === "#guide-list > .room-stage .entry:not([aria-current])") await docs(page);
    // The lamp is dimmed by its dial, which the docs page has out of sight with the landing page.
    await page.locator("[data-dimmer]").first().evaluate((dial: HTMLInputElement) => ((dial.value = "0"), dial.dispatchEvent(new Event("input", { bubbles: true }))));
    const control = page.locator(selector).first();
    await control.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const rest = await control.screenshot({ animations: "disabled" });
    await control.hover();
    if ((await changed(rest, await control.screenshot({ animations: "disabled" }))) < 30) silent.push(selector);
  }
  expect(silent).toEqual([]);
});

// A turn moves the object in the scene: where none comes, no key and no hand offers one.
test("offers no turning where no scene comes, and offers it where one does", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a window is a window");
  const stage = page.locator(".stage"), keys = page.locator(".step-first [data-turn-by]");
  await expect(stage).toHaveAttribute("data-stilled", "");
  for (const key of await keys.all()) await expect(key).toBeHidden();
  await expect(stage).not.toHaveCSS("cursor", "grab");
  test.slow();
  await withGraphics(page);
  await page.goto("/frame/object-stage");
  await expect(stage.locator("canvas")).toHaveCount(1, { timeout: 90_000 });
  for (const key of await keys.all()) await expect(key).toBeVisible();
  await expect(stage).toHaveCSS("cursor", "grab");
});

// The name is sized to end by 58% of a wide stage, on a low window too, where the style sheet draws it smaller.
test("keeps the name short of the lamp's lit parts on a wide window, low or not", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the window is set by the test");
  for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/frame/object-stage");
    await ready(page);
    await page.evaluate(() => document.fonts.ready);
    // A project's name may be longer than the lamp's: the script draws it short enough all the same.
    await page.locator("[data-fit]").evaluate((name) => {
      name.textContent = "Lighthouses";
      window.dispatchEvent(new Event("resize"));
    });
    const share = () =>
      page.locator("[data-fit]").evaluate((name) => {
        const words = document.createRange();
        words.selectNodeContents(name);
        const stage = document.querySelector("[data-scene]")!.getBoundingClientRect();
        return (words.getBoundingClientRect().right - stage.left) / stage.width;
      });
    await expect.poll(share, { message: `${width}x${height}` }).toBeLessThanOrEqual(0.59);
  }
});

// The glow under a warmed button is light too: it stays below the words, whatever the light's colour.
test("keeps a main button's words readable as it warms", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a pointer that hovers");
  await page.emulateMedia({ reducedMotion: "reduce" });
  // A blue light takes white words, which a white glow can swallow.
  await page.goto("/frame/object-stage?palette=own&own=3b6fd4");
  await ready(page);
  await page.locator("[data-dimmer]").first().fill("100");
  const button = page.locator(".step-first [data-add]");
  const { ink, words } = await button.evaluate((element) => {
    const paint = document.createElement("canvas").getContext("2d")!;
    paint.fillStyle = getComputedStyle(element).color;
    paint.fillRect(0, 0, 1, 1);
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect(), own = element.getBoundingClientRect();
    return {
      ink: [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3),
      words: { left: Math.round(box.left - own.left), top: Math.round(box.top - own.top), width: Math.round(box.width), height: Math.round(box.height) },
    };
  });
  await page.addStyleTag({ content: ".step-first [data-add] { color: transparent !important; }" });
  for (const state of ["pointed at", "pressed"]) {
    await button.hover();
    if (state === "pressed") await page.mouse.down();
    const { data } = await sharp(await button.screenshot({ animations: "disabled" })).extract(words).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const against = Array.from({ length: data.length / 3 }, (_, i) => ratio(ink, data.subarray(i * 3, i * 3 + 3))).sort((one, two) => one - two);
    expect(against[Math.floor(against.length / 10)], state).toBeGreaterThanOrEqual(4.5);
  }
});

// Forced colours take away backgrounds and shadows, which is what these states are drawn with.
test("shows what is set and chosen when the system forces its colours", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the system's colours are the same at every size");
  const states = [
    ["radio", "input:checked", "checked"],
    ["radio", "input:not(:checked)", "visibility"],
    ["checkbox", "input:checked", "checked"],
    ["slider", ".dim", "visibility"],
    ["segmented", "[aria-pressed=true]", "aria-pressed"],
    ["progress", "progress", "value"],
    ["tabs", "[role=tab][aria-selected=true]", "aria-selected"],
    ["navigation", "[aria-current=page]", "aria-current"],
    ["list", "[aria-current=true]", "aria-current"],
    ["table", "tr[aria-current=true]", "aria-current"],
  ] as const;

  /** How many pixels each state is worth: its picture against the same control without it. */
  async function worth(forcedColors: "none" | "active") {
    await page.emulateMedia({ forcedColors, reducedMotion: "reduce" });
    await docs(page);
    // Every room at its true height, so that nothing moves between a picture and the next.
    await page.addStyleTag({ content: ".room, .found { content-visibility: visible !important }" });
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    const counts: number[] = [];
    for (const [part, selector, state] of states) {
      const control = example(page, part).locator(selector).first();
      await control.scrollIntoViewIfNeeded();
      // A little room around it, for a mark that sits on its edge.
      const box = (await control.boundingBox())!;
      const clip = { x: box.x - 4, y: box.y - 4, width: box.width + 8, height: box.height + 8 };
      const take = () => page.screenshot({ clip, animations: "disabled" });
      const set = await take();
      await control.evaluate((element: HTMLInputElement, state) => {
        if (state === "checked") element.checked = false;
        else if (state === "value") element.value = 0 as unknown as string;
        else if (state === "visibility") element.style.visibility = "hidden";
        else element.removeAttribute(state);
      }, state);
      counts.push(await changed(set, await take()));
    }
    return counts;
  }

  const plain = await worth("none");
  const forced = await worth("active");
  // A colour change that goes with a mark may be lost; the mark itself has to stay.
  const lost = states.map(([part, , state], i) => (forced[i] < Math.min(120, plain[i] / 2) ? `${part} ${state}: ${forced[i]} of ${plain[i]}` : "")).filter(Boolean);
  expect(lost).toEqual([]);
});

// A plate is read whatever its metal: black steel takes dark figures no better than any dark ground.
test("reads the figures on a number plate in every palette", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the colours are the same at every size");
  for (const { id } of theme.palettes) {
    await docs(page, `?palette=${id}`);
    const plate = example(page, "list").locator(".number").first();
    await plate.scrollIntoViewIfNeeded();
    const ink = await plate.evaluate((element) => {
      const paint = document.createElement("canvas").getContext("2d")!;
      paint.fillStyle = getComputedStyle(element).color;
      paint.fillRect(0, 0, 1, 1);
      return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3);
    });
    const { data } = await sharp(await plate.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const lights = Array.from({ length: data.length / 3 }, (_, i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]).sort((one, two) => ratio(one, [0, 0, 0]) - ratio(two, [0, 0, 0]));
    // Most of the plate is its metal: the middle pixel is what the figures stand on.
    expect(ratio(ink, lights[lights.length >> 1]), id).toBeGreaterThanOrEqual(4.5);
  }
});

// The shared checklist: each control looks different pointed at, pressed, and disabled. Each is
// photographed in its own box, so that a control which only moves does not count as changed.
test("answers the pointer on every control, and shows one that is not to be had", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a pointer that hovers");
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });

  test.setTimeout(240_000);
  const controls = [
    ".bar .brand",
    ".bar .link:not([aria-current])",
    ".bar .button",
    ".step-first [data-add]",
    '.step-first .segment[aria-pressed="true"]',
    '.step-first .segment[aria-pressed="false"]',
    '.step-first .swatch[aria-pressed="true"]',
    '.step-first .swatch[aria-pressed="false"]',
    ".step-first .dim",
    ...[
      ["button", ".button-main"],
      ["link", ".link:not([aria-current])"],
      ["segmented", '.segment[aria-pressed="false"]'],
      ["menu", ".menu-item:not(:disabled)"],
      ["input", ".input"],
      ["textarea", ".input"],
      ["search", ".input"],
      ["select", ".select"],
      ["checkbox", ".checkbox"],
      ["radio", ".radio:not(:checked)"],
      ["switch", ".switch"],
      ["navigation", ".place:not([aria-current])"],
      ["tabs", '[role="tab"][aria-selected="false"]'],
      ["accordion", "summary"],
      ["list", ".entry:not([aria-current])"],
      ["table", "th:not([aria-sort]) .sort"],
      ["table", "th[aria-sort] .sort"],
      ["tooltip", ".round"],
    ].map(([part, selector]) => `#guide-${part} > .room-stage ${selector}`),
  ];
  const alike: string[] = [];
  for (const selector of controls) {
    if (selector === controls.find((one) => one.startsWith("#guide"))) await docs(page);
    const control = page.locator(selector).first();
    // A press elsewhere, or Escape, closes the tray: it is opened again to be looked at.
    const shown = async () => {
      if (selector.includes(".menu-item")) await example(page, "menu").locator("details").evaluate((menu: HTMLDetailsElement) => (menu.open = true));
    };
    await shown();
    await control.scrollIntoViewIfNeeded();
    const take = () => control.screenshot({ animations: "disabled" });
    const differs = async (state: string, rest: Buffer) => (await changed(rest, await take())) < 30 && alike.push(`${selector} ${state}`);

    await page.mouse.move(0, 0);
    const rest = await take();
    const box = (await control.boundingBox())!;
    // The dimmer is taken by its thumb, at 70% of the rail, so that the press leaves the light as it is.
    await page.mouse.move(box.x + (selector.endsWith(".dim") ? 14 + (box.width - 28) * 0.7 : box.width / 2), box.y + box.height / 2);
    await differs("pointed at", rest);
    await page.mouse.down();
    await differs("pressed", rest);
    // Let go elsewhere, so that nothing is pressed through: the dimmer where it is, so that it is not dragged.
    if (!selector.endsWith(".dim")) await page.mouse.move(0, 0);
    await page.mouse.up();
    await page.keyboard.press("Escape"); // a list a press has opened
    await control.evaluate((element: HTMLElement) => element.blur());

    // A link, a summary, and a ledger's heading are never disabled.
    if (await control.evaluate((element) => element.matches("a, summary, .sort"))) continue;
    await shown();
    const before = await take();
    await control.evaluate((element) => element.toggleAttribute("disabled", true));
    await differs("disabled", before);
    await control.evaluate((element) => element.removeAttribute("disabled"));
  }
  expect(alike).toEqual([]);
});

// A photograph may be bright where the words lie on it: the ground closes under them all the same.
test("keeps the first screen's words readable over the brightest still on a short phone", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the window is set by the test");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".still").evaluate((still) => {
    still.innerHTML = `<img alt="" src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'><rect width='9' height='9' fill='white'/></svg>">`;
  });

  // NFR-04: 3:1 for large text, the name; 4.5:1 for the line under it.
  const words = [
    [page.getByRole("heading", { level: 1 }), 3],
    [page.locator(".step-first .say > p"), 4.5],
  ] as const;
  for (const [element, bound] of words) {
    const ink = await element.evaluate((node) => {
      const paint = document.createElement("canvas").getContext("2d")!;
      paint.fillStyle = getComputedStyle(node).color;
      paint.fillRect(0, 0, 1, 1);
      return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3);
    });
    // The words go, what lies under them stays.
    await element.evaluate((node) => (node.style.color = "transparent"));
    const under = await sharp(await element.screenshot({ animations: "disabled" })).removeAlpha().raw().toBuffer();

    let least = Infinity;
    for (let at = 0; at < under.length; at += 3) least = Math.min(least, ratio(ink, under.subarray(at, at + 3)));
    expect(least).toBeGreaterThanOrEqual(bound);
  }
});

/** What a page is looked at for while something moves. */
type Sight = { of: string; what: "left" | "top" | "height" | "opacity" | "value" | "figure" };

/** Presses `press` and reads `sight` on every frame after, for a second and a half. */
async function through(page: Page, press: string, { of, what }: Sight) {
  await page.locator(press).scrollIntoViewIfNeeded({ timeout: 10_000 });
  await page.waitForTimeout(600); // what was brought into view is drawn, and at rest
  return page.evaluate(
    ([press, of, what]) =>
      new Promise<number[]>((done) => {
        const read = () => {
          const element = document.querySelector<HTMLInputElement>(of!);
          if (!element) return NaN;
          if (what === "value") return Number(element.value);
          if (what === "figure") return Number(element.textContent!.replace(/\D/g, ""));
          if (what === "opacity") return Number(getComputedStyle(element).opacity);
          return element.getBoundingClientRect()[what as "left" | "top" | "height"];
        };
        const seen = [read()], began = performance.now();
        document.querySelector<HTMLElement>(press!)!.click();
        const look = () => {
          seen.push(read());
          if (performance.now() - began < 1500) requestAnimationFrame(look);
          else done(seen.filter((value) => !Number.isNaN(value)));
        };
        requestAnimationFrame(look);
      }),
    [press, of, what],
  );
}

/** Whether something was seen on its way from where it was to where it ended. */
function passed(seen: number[], from = seen[0], to = seen.at(-1)!) {
  const [low, high] = [Math.min(from, to), Math.max(from, to)], edge = (high - low) * 0.05;
  return high > low && seen.some((value) => value > low + edge && value < high - edge);
}

const room = (part: string) => `#guide-${part} > .room-stage`;

// PRD, "Nothing blinks": a choice travels, what opens closes the same way, a list sorted
// slides into its order, and a value runs to the new one.
test.describe("nothing blinks", () => {
  test("carries the mark of a choice through the places between", async ({ page }) => {
    await docs(page);
    const moves: [string, string][] = [
      [`${room("segmented")} .segment:nth-child(3)`, `${room("segmented")} .mark`],
      [`${room("tabs")} [role=tab]:nth-child(3)`, `${room("tabs")} .mark`],
      [`${room("navigation")} .place:nth-child(4)`, `${room("navigation")} .mark`],
    ];
    for (const [press, mark] of moves) {
      const seen = await through(page, press, { of: mark, what: "left" });
      expect(passed(seen), mark).toBe(true);
      // It ends where the choice is.
      expect(Math.abs(seen.at(-1)! - (await page.locator(press).evaluate((chosen) => chosen.getBoundingClientRect().left)))).toBeLessThan(2);
    }
  });

  test("leaves nothing lit where the mark was, and opens a dialog over the page without moving it", async ({ page }) => {
    await docs(page);
    // The slit of a tab and the cap of a place left behind: how much of each shows, frame by frame.
    for (const [from, to, pseudo] of [
      [`${room("tabs")} [role=tab]:nth-child(1)`, `${room("tabs")} [role=tab]:nth-child(3)`, "::after"],
      [`${room("navigation")} .place:nth-child(1)`, `${room("navigation")} .place:nth-child(4)`, "::before"],
    ]) {
      await page.locator(to).scrollIntoViewIfNeeded();
      const lit = await page.evaluate(
        ([from, to, pseudo]) =>
          new Promise<number>((done) => {
            let most = 0;
            const read = () => {
              const style = getComputedStyle(document.querySelector(from)!, pseudo);
              // A slit shows by its width, a lit cap by its glow.
              const size = pseudo === "::after" ? (style.scale === "none" ? 1 : parseFloat(style.scale)) : style.boxShadow === "none" ? 0 : 1;
              most = Math.max(most, size * Number(style.opacity));
            };
            document.querySelector<HTMLElement>(to)!.click();
            const began = performance.now();
            const look = () => (read(), performance.now() - began < 800 ? requestAnimationFrame(look) : done(most));
            requestAnimationFrame(look);
          }),
        [from, to, pseudo],
      );
      expect(lit, from).toBeLessThan(0.05);
    }

    // The room's dialog, opened over the page: in the middle of the window, the page where it was.
    const open = page.locator(`${room("dialog")} [data-open]`);
    await open.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000); // the rooms just brought near take their true heights
    const place = () => open.evaluate((button) => [Math.round(scrollY), Math.round(button.getBoundingClientRect().top)]);
    const before = await place();
    // Pressed from the page itself: the test's own click would scroll it first.
    await open.evaluate((button: HTMLElement) => button.click());
    const dialog = page.locator(`${room("dialog")} dialog:modal`);
    await expect
      .poll(() =>
        dialog.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return Math.max(Math.abs(box.left + box.width / 2 - innerWidth / 2), Math.abs(box.top + box.height / 2 - innerHeight / 2));
        }),
      )
      .toBeLessThan(12);
    expect(await place(), "opened").toEqual(before);
    // The close is told late: until then too, the column is as long as it was, or the page jumps.
    const grown = await dialog.evaluate((element: HTMLDialogElement) => {
      const column = element.parentElement!, long = column.offsetHeight;
      element.close();
      return column.offsetHeight - long;
    });
    expect(grown, "while shutting").toBe(0);
    await expect(page.locator(`${room("dialog")} dialog[open]:not(:modal)`)).toBeVisible();
    expect(await place(), "shut").toEqual(before);
  });

  test("closes all of a message's room, leaving no step for the last frame", async ({ page }) => {
    await docs(page);
    const second = page.locator(`${room("message")} .message:nth-child(2)`);
    await second.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    // Held a hair short of its end, then let go: what is under it must already stand where it stays.
    const step = await second.evaluate(async (gone) => {
      const under = gone.nextElementSibling!, top = () => under.getBoundingClientRect().top - gone.parentElement!.firstElementChild!.getBoundingClientRect().bottom;
      gone.querySelector<HTMLElement>("[data-dismiss]")!.click();
      const [fold] = gone.getAnimations();
      fold.pause();
      fold.currentTime = Number(fold.effect!.getComputedTiming().duration) - 0.01;
      const held = top();
      fold.finish();
      await fold.finished;
      await new Promise(requestAnimationFrame);
      return Math.abs(top() - held);
    });
    // A border is never drawn thinner than a pixel until it goes.
    expect(step).toBeLessThanOrEqual(2);
  });

  test("opens again from where it was when pressed on its way out", async ({ page }) => {
    await docs(page);
    const summary = page.locator(`${room("menu")} summary`);
    await summary.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    const dip = await summary.evaluate(async (button: HTMLElement) => {
      const list = button.nextElementSibling!, read = () => Number(getComputedStyle(list).opacity), frame = () => new Promise(requestAnimationFrame);
      button.click(); // shut
      while (read() > 0.8) await frame();
      const from = read();
      button.click();
      let least = from;
      for (let i = 0; i < 6; i++) {
        await frame();
        least = Math.min(least, read());
      }
      return from - least;
    });
    expect(dip).toBeLessThan(0.2);
  });

  test("shuts a dialog that has not arrived from where it is", async ({ page }) => {
    const lit = await page.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      const bag = document.querySelector<HTMLElement>('dialog[data-name="bag"]')!, read = (of: Element) => Number(getComputedStyle(of).opacity);
      document.querySelector<HTMLElement>(".step-first [data-add]")!.click();
      // Held a third of the way in, so that a slow machine sees the same.
      await frame();
      const [arriving] = bag.getAnimations().filter((motion) => (motion as CSSTransition).transitionProperty === "opacity");
      arriving.pause();
      arriving.currentTime = 40;
      const was = read(bag);
      bag.querySelector<HTMLElement>("[data-close]")!.click();
      await frame();
      return { was, leaving: read(document.querySelector("dialog[data-leaving]")!) };
    });
    expect(lit.was).toBeLessThan(0.8);
    expect(lit.leaving).toBeLessThanOrEqual(lit.was);
  });

  test("runs the price to the new one, and lets new words and a new count take the old ones' place", async ({ page }) => {
    const price = await through(page, '.step-first [data-shade="globe"]', { of: "[data-total]", what: "figure" });
    expect(passed(price, 380, 420), "the price").toBe(true);
    for (const [press, of] of [
      ['.step-first [data-shade="cone"]', "[data-chosen]"],
      [".step-first [data-add]", "[data-count]"],
    ]) {
      const seen = await through(page, press, { of, what: "opacity" });
      expect(Math.min(...seen), of).toBeLessThan(0.9);
      expect(seen.at(-1), of).toBe(1);
    }
    // What goes into the bag is what was chosen, however far the price has run.
    await expect(page.locator("[data-bag]")).toContainText("€400");
  });

  // A late frame puts two clocks apart, and the words must not go by one of their own.
  test("keeps the words of a fold in sight until it has shut, however long that takes", async ({ page }) => {
    await docs(page);
    const second = `${room("accordion")} details:nth-child(2)`;
    await page.locator(`${second} summary`).click();
    await expect(page.locator(second)).toHaveAttribute("open", "");
    await page.waitForTimeout(800);
    const seen = await page.evaluate(async (second) => {
      const details = document.querySelector<HTMLElement>(second)!, words = details.querySelector("p")!;
      const sight = () => getComputedStyle(words).visibility, frame = () => new Promise(requestAnimationFrame);
      details.querySelector("summary")!.click();
      await frame();
      // Held where it stands for longer than it takes to shut.
      const [fold] = details.getAnimations();
      fold.pause();
      await new Promise((done) => setTimeout(done, 1000));
      const held = sight();
      fold.finish();
      await frame();
      await frame();
      return [held, sight()];
    }, second);
    expect(seen).toEqual(["visible", "hidden"]);
  });

  test("runs a height where the browser cannot size to auto", async ({ page }) => {
    await docs(page);
    // Firefox and Safari have no `interpolate-size`: this takes it from this one too.
    await page.addStyleTag({ content: ".accordion { interpolate-size: numeric-only !important; }" });
    const second = `${room("accordion")} details:nth-child(2)`;
    for (const turn of ["opening", "shutting"]) {
      const seen = await through(page, `${second} summary`, { of: second, what: "height" });
      expect(passed(seen), turn).toBe(true);
    }
  });

  test("shuts the room's own dialog softly when it plays again", async ({ page }) => {
    await docs(page);
    // It keeps its box while it fades: taken from the page at once, it would read no height.
    const seen = await through(page, "#guide-dialog [data-replay]", { of: `${room("dialog")} .dialog`, what: "height" });
    expect(Math.min(...seen)).toBeGreaterThan(0);
  });

  test("closes what opened, and slides what is sorted or put away", async ({ page }) => {
    await docs(page);
    const menu = await through(page, `${room("menu")} summary`, { of: `${room("menu")} .menu-list`, what: "opacity" });
    expect(passed(menu, 1, 0), "the menu").toBe(true);

    // The room's dialog stands open: it goes over the page from there, and is never out on the way.
    const opener = page.locator(`${room("dialog")} [data-open]`);
    await opener.evaluate((button) => button.scrollIntoView({ block: "end", behavior: "instant" }));
    const lit = await through(page, `${room("dialog")} [data-open]`, { of: `${room("dialog")} dialog`, what: "opacity" });
    expect(Math.min(...lit), "the dialog, opened").toBeGreaterThan(0.9);
    await page.keyboard.press("Escape");
    await expect(page.locator(`${room("dialog")} dialog[open]:not(:modal)`)).toHaveCSS("opacity", "1");
    const tops = await through(page, `${room("dialog")} [data-open]`, { of: `${room("dialog")} dialog`, what: "top" });
    expect(passed(tops), "from where it stood to the middle").toBe(true);
    await expect(page.locator(`${room("dialog")} dialog:modal`)).toBeVisible();
    const dialog = await through(page, `${room("dialog")} dialog .button:not(.button-main)`, { of: "dialog[data-leaving]", what: "opacity" });
    expect(passed(dialog, 1, 0), "the dialog").toBe(true);
    await expect(page.locator("dialog[data-leaving]")).toHaveCount(0);

    const rows = await through(page, `${room("table")} th:nth-child(2) .sort`, { of: `${room("table")} tbody tr:nth-child(1) td`, what: "top" });
    expect(new Set(rows.map(Math.round)).size, "the ledger's rows").toBeGreaterThan(3);

    const message = await through(page, `${room("message")} .message:nth-child(2) [data-dismiss]`, { of: `${room("message")} .message:nth-child(3)`, what: "top" });
    expect(passed(message), "what is under a message put away").toBe(true);
    await expect(page.locator(`${room("message")} .message:nth-child(2)`)).toBeHidden();
  });

  test("runs the light to a preset, and keeps one preset marked whatever the light", async ({ page }, info) => {
    test.skip(info.project.name === "phone", "a phone has no presets");
    const slider = await through(page, ".step-first [data-level-set='100']", { of: ".step-first [data-dimmer]", what: "value" });
    expect(passed(slider, 70, 100)).toBe(true);
    expect(await page.locator("html").evaluate((root) => root.style.getPropertyValue("--level"))).toBe("1");

    // In the slow light of the preview's loop, and under the hand, the mark rests at the nearest.
    const marked = await page.evaluate(() => {
      const dimmer = document.querySelector<HTMLInputElement>(".step-first [data-dimmer]")!;
      return Array.from({ length: 101 }, (_, level) => {
        dimmer.value = String(100 - level);
        dimmer.dispatchEvent(new Event("input", { bubbles: true }));
        return [...document.querySelectorAll(".step-first [data-level-set][aria-pressed='true']")].map((preset) => preset.textContent).join();
      });
    });
    expect(new Set(marked)).toEqual(new Set(["Full", "Evening", "Low"]));
    expect(marked.filter((preset, at) => preset !== marked[at - 1])).toEqual(["Full", "Evening", "Low"]);
  });

  // Each comes and goes in its own time: told by the transition that starts, on whatever machine.
  test("brings in what a pointer brings, none of it in one frame", async ({ page }, info) => {
    await docs(page);
    test.skip(info.project.name !== "laptop", "a pointer that hovers");
    await page.evaluate(() => {
      const ran: string[] = [];
      Object.assign(window, { ran });
      document.addEventListener("transitionrun", (event) => ran.push(event.propertyName), true);
    });
    const ran = () => page.evaluate(() => (window as unknown as { ran: string[] }).ran.splice(0));
    for (const [over, brought] of [
      [`${room("button")} .button:not(.button-main)`, "--glow"],
      [`${room("button")} .button-main`, "box-shadow"],
      [`${room("menu")} .menu-item:nth-child(2)`, "background-color"],
      [`${room("switch")} .switch`, "stroke"],
      [`${room("table")} tbody tr:nth-child(2) td:nth-child(1)`, "background-size"],
      [`${room("table")} th:nth-child(2) .sort`, "opacity"],
      [`${room("checkbox")} .checkbox`, "--lit"],
      [`${room("slider")} .dim`, "--ring"],
      [`${room("tabs")} [role=tab][aria-selected="true"]`, "box-shadow"],
    ]) {
      await page.locator(over).first().scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await page.waitForTimeout(600);
      await ran();
      await page.locator(over).first().hover();
      await expect.poll(ran, brought).toContain(brought);
    }
    // And the line under a field draws back as it came.
    const field = page.locator(`${room("input")} .input`).first();
    await field.focus();
    await page.waitForTimeout(900);
    await ran();
    await field.blur();
    await expect.poll(ran, "the field's line").toContain("background-size");
  });

  test("lights the new place without a flash at the old", async ({ page }) => {
    await docs(page);
    const places = page.locator(`${room("navigation")} .places`);
    await places.scrollIntoViewIfNeeded();
    await expect(places).toHaveAttribute("data-marked", /.*/);
    await page.waitForTimeout(900);
    // The old place's own light stays out of sight: the mark carries the light away.
    const own = await places.evaluate((bar) => {
      const [first, , third] = bar.querySelectorAll<HTMLElement>(".place");
      third.click();
      return getComputedStyle(first, "::after").opacity;
    });
    expect(own).toBe("0");
  });

  test("shows a busy search and a busy button without moving them, or cutting", async ({ page }) => {
    await docs(page);
    const search = page.locator(`${room("search")} .search`).first();
    await search.scrollIntoViewIfNeeded();
    const seen = await search.evaluate((box) => {
      const field = box.querySelector("input")!, top = () => field.getBoundingClientRect().top - box.parentElement!.getBoundingClientRect().top;
      const rest = top();
      box.setAttribute("aria-busy", "true");
      return { moved: top() - rest, at: Number(getComputedStyle(box, "::after").opacity) };
    });
    expect(seen.moved).toBe(0);
    expect(seen.at).toBeLessThan(0.5);
    await expect.poll(() => search.evaluate((box) => getComputedStyle(box, "::after").opacity)).toBe("1");

    const button = page.locator(`${room("button")} .button-main`).first();
    await button.scrollIntoViewIfNeeded();
    const shown = await button.evaluate((one) => {
      one.setAttribute("aria-busy", "true");
      return Number(getComputedStyle(one, "::after").opacity);
    });
    expect(shown, "the button's bar").toBeLessThan(0.5);
    await expect.poll(() => button.evaluate((one) => getComputedStyle(one, "::after").opacity)).toBe("1");
  });

  test("fades a mark where nothing is chosen, and brings it back where the choice is", async ({ page }) => {
    await docs(page);
    const group = page.locator(`${room("segmented")} .segments`), mark = group.locator(".mark");
    await group.scrollIntoViewIfNeeded();
    await group.locator(".segment").evaluateAll((segments) => segments.forEach((segment) => segment.setAttribute("aria-pressed", "false")));
    await expect(mark).toHaveCSS("opacity", "0");
    const third = group.locator(".segment").nth(2);
    await third.evaluate((segment: HTMLElement) => segment.click());
    await expect(mark).toHaveCSS("opacity", "1");
    // It comes up where the choice is, not from where the last one was.
    await expect.poll(() => third.evaluate((segment) => Math.abs(segment.getBoundingClientRect().left - segment.parentElement!.querySelector(".mark")!.getBoundingClientRect().left))).toBeLessThan(2);
  });

  test("lets the panels of two tabs cross, one of them always in sight", async ({ page }) => {
    await docs(page);
    const tabs = `${room("tabs")} .tabs`;
    await page.locator(tabs).scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const least = await page.evaluate(async (tabs) => {
      const panels = [...document.querySelectorAll(`${tabs} [role=tabpanel]`)];
      const shown = () => panels.reduce((sum, panel) => sum + (getComputedStyle(panel).visibility === "hidden" ? 0 : Number(getComputedStyle(panel).opacity)), 0);
      document.querySelector<HTMLElement>(`${tabs} [role=tab]:nth-child(3)`)!.click();
      let seen = shown();
      for (const began = performance.now(); performance.now() - began < 900; ) {
        await new Promise(requestAnimationFrame);
        seen = Math.min(seen, shown());
      }
      return seen;
    }, tabs);
    expect(least).toBeGreaterThan(0.7);
  });

  test("gives rows on their way a ground, and takes it back", async ({ page }) => {
    await docs(page);
    const body = page.locator(`${room("table")} table tbody`);
    await body.scrollIntoViewIfNeeded();
    const ground = await page.evaluate(() => {
      const probe = document.body.appendChild(Object.assign(document.createElement("i"), { style: "background-color: var(--color-ground)" }));
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    // It fades in before the rows meet: none at the press, the page's ground at its end.
    const flying = await body.evaluate((rows) => {
      rows.closest("table")!.querySelector<HTMLElement>("th:nth-child(2) .sort")!.click();
      const cell = rows.querySelector("tr:not([aria-current]) td")!;
      const at = getComputedStyle(cell).backgroundColor;
      cell.getAnimations().find((one) => (one as CSSTransition).transitionProperty === "background-color")?.finish();
      return { at, then: getComputedStyle(cell).backgroundColor };
    });
    expect(flying.at).not.toBe(ground);
    expect(flying.then).toBe(ground);
    await expect(body).not.toHaveAttribute("data-sorting", /.*/);
  });

  test("leaves a table's empty words alone under the pointer", async ({ page }, info) => {
    await docs(page);
    test.skip(info.project.name !== "laptop", "a pointer that hovers");
    const none = page.locator("#guide-table tr.none td").first();
    await none.scrollIntoViewIfNeeded();
    // It stands among the posed states, which take no pointer of their own.
    await none.evaluate((cell) => cell.closest("[inert]")!.removeAttribute("inert"));
    await none.hover();
    expect(await none.evaluate((cell) => cell.matches(":hover"))).toBe(true);
    await page.waitForTimeout(600);
    await expect(none).toHaveCSS("background-image", "none");
    await expect(none).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test("keeps a tooltip and a menu inside the window, wherever their control stands", async ({ page }) => {
    await docs(page);
    // A room not drawn holds what is fixed within it, and nothing in it moves.
    await page.addStyleTag({ content: ".room, .found { content-visibility: visible !important; contain: none !important }" });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    const within = (box: Locator) => box.evaluate((element) => [element.getBoundingClientRect().left, document.documentElement.clientWidth - element.getBoundingClientRect().right]);
    for (const side of ["left", "right"]) {
      const tip = page.locator(`${room("tooltip")} .tip`);
      await tip.evaluate((element: HTMLElement, side) => Object.assign(element.style, { position: "fixed", top: "50%", left: "", right: "", [side]: "0px" }), side);
      await tip.locator("button, a").first().focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      const tag = tip.locator(".tip-tag");
      await expect(tag).toBeVisible();
      for (const off of await within(tag)) expect(off, `the tag, ${side}`).toBeGreaterThanOrEqual(0);

      const menu = page.locator(`${room("menu")} .menu`);
      await menu.evaluate((element: HTMLDetailsElement, side) => Object.assign(Object.assign(element, { open: false }).style, { position: "fixed", top: "30%", left: "", right: "", [side]: "0px" }), side);
      await menu.locator("summary").evaluate((summary: HTMLElement) => summary.click());
      const list = menu.locator(".menu-list");
      await expect(list).toHaveCSS("opacity", "1");
      for (const off of await within(list)) expect(off, `the menu, ${side}`).toBeGreaterThanOrEqual(0);
      await menu.locator("summary").evaluate((summary: HTMLElement) => summary.click());
      await expect(list).toHaveCSS("opacity", "0");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(wide);
  });

  test("opens a dialog with the focus on the button that keeps", async ({ page }) => {
    await docs(page);
    const open = page.locator(`${room("dialog")} [data-open]`);
    await open.scrollIntoViewIfNeeded();
    await open.click();
    await expect(page.locator(`${room("dialog")} dialog:modal .button-main`)).toBeFocused();
  });

  test("shrinks a name of several words by the height of its stage too", async ({ page }) => {
    const share = await page.evaluate(() => {
      const name = document.querySelector<HTMLElement>("[data-fit]")!;
      name.innerHTML = "Studio<br>of the<br>North<br>Light";
      dispatchEvent(new Event("resize"));
      return name.offsetHeight / document.querySelector("[data-scene]")!.clientHeight;
    });
    expect(share).toBeLessThanOrEqual(0.41);
  });

  test("changes at once where less movement is asked for", async ({ page }, info) => {
    await docs(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen = await through(page, `${room("segmented")} .segment:nth-child(3)`, { of: `${room("segmented")} .mark`, what: "left" });
    expect(passed(seen)).toBe(false);
    expect(seen.at(-1)).toBeGreaterThan(seen[0]);
    if (info.project.name === "phone") return; // no presets there
    await page.goto("/frame/object-stage");
    await ready(page);
    const slider = await through(page, ".step-first [data-level-set='100']", { of: ".step-first [data-dimmer]", what: "value" });
    expect(passed(slider, 70, 100)).toBe(false);
  });
});

test("gives the panel the whole width of a screen held upright", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the sizes are set here");
  // Short phones and small tablets: a panel narrower than the words wraps its rows.
  for (const [width, height, wide] of [[390, 694, 358], [768, 1024, 544]]) {
    await page.setViewportSize({ width, height });
    const panel = () => hero(page).locator(".config").evaluate((element) => (element as HTMLElement).offsetWidth);
    await expect.poll(panel, { message: `${width}x${height}` }).toBe(wide);
  }
});

// The recorder's first picture: no still may lie over the scene.
test("shows no still once its clock is held", async ({ page }) => {
  test.setTimeout(150_000); // a scene started in software
  await withGraphics(page);
  await page.addInitScript(() => void (window.rupaHeld = true));
  await page.goto("/frame/object-stage");
  await page.waitForFunction(() => window.rupaClock, undefined, { timeout: 90_000 });
  await page.evaluate(() => window.rupaClock!.seek(0));
  await expect(page.locator(".still")).toBeHidden();
});

// Multisampling averages before tone mapping: left so, one very bright sample takes its pixel
// and the edge of what shines steps.
test("smooths the edges of what shines as far as those of what does not", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "the size is set here");
  test.setTimeout(240_000);
  await withGraphics(page);
  await page.addInitScript(() => void (window.rupaHeld = true));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto("/frame/object-stage");
  await page.waitForFunction(() => window.rupaClock, undefined, { timeout: 180_000 });
  // The lamp taken apart, whose parts are rimmed with light far past white.
  await page.locator("[data-story] > section").nth(2).evaluate((step) => scrollTo(0, step.getBoundingClientRect().top + scrollY));
  // Read in the task that drew it: after that the drawing is gone.
  const drawn = await page.evaluate(() => {
    window.rupaClock!.seek(0.001);
    return document.querySelector<HTMLCanvasElement>("[data-scene] canvas")!.toDataURL();
  });
  const { data, info: size } = await sharp(Buffer.from(drawn.split(",")[1], "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = (at: number) => 0.2126 * data[at * 3] + 0.7152 * data[at * 3 + 1] + 0.0722 * data[at * 3 + 2];
  let part = 0, bright = 0;
  for (let at = 2; at < size.width * size.height - 2; at++) {
    const value = light(at), before = light(at - 1), after = light(at + 1);
    const low = Math.min(before, after), high = Math.max(before, after);
    // A pixel part-way across a strong edge, with flat ground on both sides.
    if (high - low < 90 || value < low + 4 || value > high - 4) continue;
    if (Math.abs(light(at - 2) - before) > 12 || Math.abs(light(at + 2) - after) > 12) continue;
    part++;
    if (value > low + 0.8 * (high - low)) bright++;
  }
  // Smoothed evenly, such pixels lie all the way across: a fifth of them near the bright side.
  expect(part).toBeGreaterThan(100);
  expect(bright / part).toBeLessThan(0.33);
});
