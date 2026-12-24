// Object Stage's own page: what the visitor does with the lamp, and what the page answers.
// No graphics card is claimed, so the still stands where the scene would and this is quick.
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { readValues, setValues } from "../../scripts/loop.mts";
import { theme } from "../../src/themes/object-stage/theme";
import { ready } from "./frame-page";

/** The first screen, and the large example of a component: the guide says the same words again. */
const hero = (page: Page) => page.locator(".step-first");
const example = (page: Page, part: string) => page.locator(`#guide-${part} > .room-stage`);

test.beforeEach(async ({ page }) => {
  await page.goto("/frame/object-stage");
  await ready(page);
});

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
  expect(errors).toEqual([]);
});

test("works its examples: tabs by the arrow keys, a ledger by its headings, a dialog and a menu by Escape", async ({ page }) => {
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

// A screen an agent composes from the look may let a section rise, and the theme's page has
// none: one is put under the guide. A control already in view takes the focus without a
// scroll, and no scroll means no rising.
test("shows a section that holds the focus before it has risen", async ({ page }) => {
  await page.locator("main").evaluate((main) => main.insertAdjacentHTML("beforeend", '<section data-rise><button type="button">Further</button></section>'));
  const section = page.locator("section[data-rise]");
  await expect(section).toHaveCSS("opacity", "0");

  await section.getByRole("button").evaluate((button: HTMLElement) => button.focus({ preventScroll: true }));
  await expect(section).toHaveCSS("opacity", "1");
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
  await page.locator("[data-dimmer]").first().fill("0");
  const silent: string[] = [];
  for (const selector of [
    ".bar .button",
    ".step-first .round",
    "#guide-list > .room-stage .entry:not([aria-current])",
    "#guide-table > .room-stage tbody tr:not([aria-current])",
    "#guide-tooltip > .room-stage .round",
  ]) {
    const control = page.locator(selector).first();
    await control.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    const rest = await control.screenshot({ animations: "disabled" });
    await control.hover();
    if ((await changed(rest, await control.screenshot({ animations: "disabled" }))) < 30) silent.push(selector);
  }
  expect(silent).toEqual([]);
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
    await page.goto("/frame/object-stage");
    await ready(page);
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
    await page.goto(`/frame/object-stage?palette=${id}`);
    await ready(page);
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
    ".step-first .round",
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
