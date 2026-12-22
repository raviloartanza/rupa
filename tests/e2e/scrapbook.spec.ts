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
