// What Scrapbook does: the loose things on the table are picked up by their pins and stuck down
// elsewhere, a postcard turns over, a pile of letters is leafed through, stickers go onto an
// envelope and come off again, and the reply card is stamped and posted.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

const open = async (page: Page) => {
  await page.goto("/frame/scrapbook/landing");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  // The things are dealt onto the table first.
  await page.waitForFunction(() => document.getAnimations().every((one) => one.playState !== "running"));
};

const at = async (piece: Locator) => (await piece.boundingBox())!;
// How far down its table a thing lies: unlike a place on the screen, a scroll does not change it.
const down = (piece: Locator) => piece.evaluate((element) => element.getBoundingClientRect().top - element.closest("[data-table]")!.getBoundingClientRect().top);
// At once: the page scrolls smoothly by itself, and a pointer aimed during that would miss.
const bring = (locator: Locator) => locator.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("lifts a thing by its pin, carries it by the arrow keys, and tapes it down", async ({ page }) => {
  await open(page);
  const piece = page.locator(".postcard");
  const pin = page.getByRole("button", { name: "Move the postcard" });
  await bring(pin);
  await pin.focus();
  const before = await down(piece);
  await page.keyboard.press("Enter");
  await expect(piece).toHaveAttribute("data-held", "");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  // Downward: on a phone a thing is as wide as the table and has no room to either side.
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(piece).not.toHaveAttribute("data-held", "");
  await expect(piece).toHaveAttribute("data-taped", "");
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => down(piece)).toBeGreaterThan(before + 30);
});

test("is dragged by the mouse or the finger, and never off the table", async ({ page }) => {
  await open(page);
  const piece = page.locator(".ticket");
  const pin = page.getByRole("button", { name: "Move the ticket" });
  await bring(pin);
  const from = await at(pin);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(page.viewportSize()!.width + 200, from.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(piece).toHaveAttribute("data-taped", "");
  const box = await at(piece);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 2);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("turns a postcard over, and reads only the side that shows", async ({ page }) => {
  await open(page);
  const card = page.locator(".postcard");
  const turn = card.getByRole("button", { name: "Turn over the postcard" });
  await expect(card.locator(".back")).toHaveAttribute("inert", "");
  await turn.press("Enter");
  await expect(turn).toHaveAttribute("aria-pressed", "true");
  await expect(card.locator(".front")).toHaveAttribute("inert", "");
  await expect(card.locator(".back")).not.toHaveAttribute("inert", "");
});

test("leafs through the pile: the top letter goes to the bottom", async ({ page }) => {
  await open(page);
  const top = page.locator('.letter[data-at="0"]');
  const first = await top.getAttribute("aria-label");
  await page.getByRole("button", { name: "Next letter" }).click();
  await expect(top).not.toHaveAttribute("aria-label", first!);
  await expect(page.locator('.letter[data-at="3"]')).toHaveAttribute("aria-label", first!);
  const turn = page.getByRole("button", { name: "Turn the letter over" });
  await turn.click();
  await expect(top.locator(".front")).toHaveAttribute("inert", "");
});

test("sticks up to five things on the envelope, and peels them off again", async ({ page }) => {
  await open(page);
  const sheet = page.locator(".stickers");
  const stuck = page.locator(".stuck button");
  for (const name of ["Bread", "Night trains", "Gardens", "Birds", "Old maps"]) await sheet.getByRole("button", { name }).click();
  await expect(stuck).toHaveCount(5);
  await expect(sheet.getByRole("button", { name: "Tea" })).toBeDisabled();
  await expect(page.locator(".match")).toContainText("bread, night trains, gardens, birds and old maps");
  await page.getByRole("button", { name: "Peel off Gardens" }).click();
  await expect(stuck).toHaveCount(4);
  await expect(sheet.getByRole("button", { name: "Tea" })).toBeEnabled();
  await sheet.getByRole("button", { name: "Bread" }).click();
  await expect(stuck).toHaveCount(3);
});

test("stamps and posts the reply card, and sends the plane off", async ({ page }) => {
  await open(page);
  await page.getByLabel("Your name").fill("Sam");
  await page.getByRole("button", { name: "Stamp and post" }).click();
  await expect(page.locator(".answer")).toContainText("Posted, Sam.");
  await expect(page.locator(".postmark[data-stamped]")).toBeVisible();
  await expect(page.locator("[data-object]")).toHaveAttribute("data-post", "1");
});

// At opacity 0 a browser draws nothing, and then draws it all in the frames that deal it, which
// on a slow machine stopped the scroll for seconds.
test("draws what waits to be dealt before it is dealt", async ({ page }) => {
  await open(page);
  const waiting = page.locator("[data-slip='out'] > *");
  expect(await waiting.count()).toBeGreaterThan(0);
  for (const style of await waiting.evaluateAll((all) => all.map((one) => getComputedStyle(one)).map(({ opacity, willChange }) => ({ opacity, willChange })))) {
    expect(Number(style.opacity)).toBeGreaterThan(0);
    expect(Number(style.opacity)).toBeLessThan(0.01);
    expect(style.willChange).toContain("opacity");
  }
  // Its layer stays once dealt: giving it up would have the whole section drawn again.
  await bring(page.locator("#pile"));
  await expect(page.locator("#pile")).toHaveAttribute("data-slip", "in");
  expect(await page.locator("#pile > :first-child").evaluate((element) => getComputedStyle(element).willChange)).toContain("opacity");
});

test("casts the torn sheet's shadow without a filter over the whole note", async ({ page }) => {
  await open(page);
  const note = page.locator(".note");
  expect(await note.evaluate((element) => getComputedStyle(element).filter)).toBe("none");
  expect(await note.evaluate((element) => getComputedStyle(element, "::after").clipPath)).toContain("polygon");
});

test("draws the two big turned sheets on layers of their own", async ({ page }) => {
  await open(page);
  for (const sheet of [".note", ".pad"]) expect(await page.locator(sheet).evaluate((element) => getComputedStyle(element, "::before").willChange)).toBe("transform");
});

test("moves nothing by itself under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("[data-slip='out']")).toHaveCount(0);
  await page.getByRole("button", { name: "Next letter" }).click();
  await page.locator(".stickers").getByRole("button", { name: "Bread" }).click();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("tells a sticker that was taken at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const sticker = page.locator(".stickers button").first();
  expect(await toldApart(sticker, () => sticker.evaluate((element) => element.setAttribute("aria-pressed", "true")))).toBeGreaterThan(60);
});

test("cuts each picture out of layers of paper, edged and lifted", async ({ page }) => {
  await open(page);
  const pictures = page.locator(".landing svg.cut");
  await expect(pictures).toHaveCount(6);
  for (const picture of await pictures.all()) expect(await picture.locator("path").count()).toBeGreaterThanOrEqual(4);
  const layer = await pictures
    .first()
    .locator("path")
    .first()
    .evaluate((path) => [getComputedStyle(path).stroke, getComputedStyle(path).filter]);
  expect(layer[0]).not.toBe("none");
  expect(layer[1]).toContain("#lift");
});

test("picks up a note beside the pile by its pin", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const note = page.locator(".sticky").first();
  const pin = page.getByRole("button", { name: "Move the first note" });
  await bring(pin);
  await pin.focus();
  const before = await down(note);
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("data-held", "");
  // Upward: below the laptop the notes lie at the foot of their table, which nothing leaves.
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("data-taped", "");
  await expect.poll(() => down(note)).toBeLessThan(before - 30);
});

test("lets nothing that lies on the table cover a key or a line to write on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const covered = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".landing :is(a, button, input, select)")]
      .filter((key) => !key.closest("[inert]") && !key.matches(":disabled"))
      .filter((key) => {
        key.scrollIntoView({ block: "center", behavior: "instant" });
        const box = key.getBoundingClientRect();
        return [[0.5, 0.5], [0.5, 0.15], [0.5, 0.85], [0.1, 0.5], [0.9, 0.5]].some(([x, y]) => !key.contains(document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)));
      })
      .map((key) => key.getAttribute("aria-label") ?? key.textContent ?? key.id),
  );
  expect(covered).toEqual([]);
});

test("lays the envelope under the sheet of stickers, and the notes on the pile", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1024, "below the laptop the things lie one under another");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const meet = async (one: string, other: string) => {
    const [a, b] = [await at(page.locator(one)), await at(page.locator(other))];
    return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  };
  expect(await meet(".stickers", ".envelope")).toBe(true);
  expect(await meet(".stickies", ".deck")).toBe(true);
  expect(await meet(".match", ".envelope")).toBe(true);
});

test("writes on paper in pen on a dark table, links that look like keys too", async ({ page }) => {
  await page.goto("/frame/scrapbook/landing?base=black-album");
  await page.waitForLoadState("networkidle");
  const ink = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).color);
  const pen = await ink(".note h1");
  for (const key of [".note a.button:not(.button-primary)", ".turn", ".keys .button:not(.button-primary)"]) expect(await ink(key), key).toBe(pen);
});
