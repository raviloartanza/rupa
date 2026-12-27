// The festival's badge, further down Kinetic Type's page: a name typed is set on a card that is
// played with, and a press on the card prints it again on the next field.
import { expect, test, type Frame, type Page } from "@playwright/test";
import sharp from "sharp";
import { ready } from "./frame-page";

const card = (page: Page | Frame) => page.locator("[data-proof]");
/** The face of the card in use: the others are inert. */
const face = (page: Page | Frame) => card(page).locator("[data-view]:not([inert])");
const word = (page: Page | Frame) => face(page).locator("[data-word]");
const field = (page: Page | Frame) => page.getByRole("region", { name: "Your festival badge" }).getByLabel("Name on your badge");
const press = (page: Page | Frame) => card(page).getByRole("button", { name: "Print the badge in the next colour" });

/** The letters that stand drawn on the face in use, in no order: an element is made when its letter first shows. */
const drawn = (page: Page | Frame) =>
  face(page)
    .locator(".letters > span")
    .evaluateAll((all) =>
      (all as HTMLElement[])
        .filter((one) => one.style.visibility !== "hidden" && Number(one.style.opacity || 1) > 0.5)
        .map((one) => one.textContent!.trim())
        .join(""),
    )
    .then((text) => [...text].sort().join(""));
const lettersOf = (name: string) => [...name.replaceAll(" ", "")].sort().join("");

/** Where the ink lies in the word's box, in shares of it. */
async function inked(page: Page) {
  const { data, info } = await sharp(await word(page).screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
  // Ink or paper, whichever is rarer at the corner of the box, is the letter.
  const ground = data[0];
  let left = info.width, right = 0, top = info.height, bottom = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (Math.abs(data[y * info.width + x] - ground) > 100) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
  return { left: left / info.width, right: right / info.width, top: top / info.height, bottom: bottom / info.height };
}

async function open(page: Page) {
  await page.goto("/frame/kinetic-type");
  await ready(page);
  await card(page).scrollIntoViewIfNeeded();
  await expect.poll(() => drawn(page), { timeout: 20_000 }).toBe(lettersOf("MAKE READY"));
}

test("carries the festival's own word, then the name typed, filling the card", async ({ page }) => {
  await open(page);
  await field(page).fill("Ada Lovelace");

  await expect(word(page)).toHaveAttribute("data-word", "ADA LOVELACE");
  await expect.poll(() => drawn(page)).toBe(lettersOf("ADA LOVELACE"));
  // A screen reader hears the name, not its letters.
  await expect(face(page).getByRole("heading", { name: "Ada Lovelace" })).toBeAttached();
  await expect(async () => {
    const ink = await inked(page);
    expect(ink.left).toBeLessThan(0.04);
    expect(ink.right).toBeGreaterThan(0.96);
    expect(ink.top).toBeLessThan(0.04);
    expect(ink.bottom).toBeGreaterThan(0.96);
  }).toPass({ timeout: 10_000 });
});

test("waves only while it is in sight, and costs nothing until then", async ({ page }, info) => {
  // A low window, as a laptop's: there the card begins just under its foot.
  if (info.project.name === "laptop") await page.setViewportSize({ width: 1536, height: 695 });
  await page.goto("/frame/kinetic-type");
  await ready(page);
  /** Where every letter of the card stands, over half a second. */
  const moved = async () => {
    const places = () => card(page).locator(".letters > span").evaluateAll((all) => (all as HTMLElement[]).map((one) => one.style.transform).join());
    const first = await places();
    await page.waitForTimeout(500);
    return first !== (await places());
  };
  // Below the window at first, if only by a little: it does not move there.
  await page.waitForTimeout(1500);
  expect((await card(page).boundingBox())!.y).toBeGreaterThan(page.viewportSize()!.height);
  expect(await moved()).toBe(false);

  await card(page).scrollIntoViewIfNeeded();
  await expect.poll(moved).toBe(true);
});

test("sets each key at once, without the hairline", async ({ page }) => {
  await open(page);
  await field(page).fill("Ada");
  await expect.poll(() => drawn(page)).toBe("AAD");

  await field(page).press("End");
  await field(page).press("m");
  // Well inside a beat of the press: a turn would take more than a second.
  await expect.poll(() => drawn(page), { timeout: 900, intervals: [50] }).toBe("AADM");
});

test("takes what the face can draw, 14 at most, and shows its own word when empty", async ({ page }) => {
  await open(page);
  await field(page).fill("Zoë ☺ 漢 Dvořák");
  await expect(word(page)).toHaveAttribute("data-word", "ZOË DVOŘÁK");

  await field(page).fill("  ☺  ");
  await expect(word(page)).toHaveAttribute("data-word", "MAKE READY");

  await field(page).fill("");
  await field(page).pressSequentially("Bartholomew Jones");
  await expect(field(page)).toHaveValue("Bartholomew Jo");
  await expect.poll(() => drawn(page)).toBe(lettersOf("BARTHOLOMEW JO"));
});

test("is printed on the next field at a press, by pointer and by keyboard", async ({ page }) => {
  await open(page);
  await field(page).fill("Ada");
  await expect(face(page)).toHaveAttribute("data-field", "ground");

  await press(page).click();
  await expect(face(page)).toHaveAttribute("data-field", "accent");
  await expect(page.locator("[data-badge-said]")).toHaveText("Badge printed on colour");

  await press(page).focus();
  await page.keyboard.press("Enter");
  await expect(face(page)).toHaveAttribute("data-field", "ink");
  await page.keyboard.press("Space");
  await expect(face(page)).toHaveAttribute("data-field", "ground");
  await expect(press(page)).toBeFocused();
  // The name stays, and the poster above has not turned.
  await expect.poll(() => drawn(page)).toBe("AAD");
  await expect(page.locator("[data-poster]")).toHaveAttribute("data-at", /^0?$/);
});

test("is simply there under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);

  await field(page).fill("Ada");
  await expect.poll(() => drawn(page)).toBe("AAD");
  await press(page).click();
  await expect(face(page)).toHaveAttribute("data-field", "accent");
  await expect(card(page).locator("[data-entering]")).toHaveCount(0);
});

test("sets the name while the page's motion is paused", async ({ page }) => {
  // Paused as the page that holds a theme pauses it: the theme in a frame of that page, told to rest.
  await page.goto("/frame/kinetic-type");
  await ready(page);
  await page.evaluate(() => document.body.replaceChildren(Object.assign(document.createElement("iframe"), { src: location.href, style: "position:fixed;inset:0;width:100%;height:100%;border:0" })));
  const theme = (await (await page.waitForSelector("iframe")).contentFrame())!;
  await ready(theme);
  await card(theme).scrollIntoViewIfNeeded();
  await expect.poll(() => drawn(theme), { timeout: 20_000 }).toBe(lettersOf("MAKE READY"));
  await page.evaluate(() => document.querySelector("iframe")!.contentWindow!.postMessage({ type: "rupa:pause", paused: true }, location.origin));
  await expect(theme.locator("html")).toHaveAttribute("data-paused", "");

  await field(theme).fill("Ada");
  await expect.poll(() => drawn(theme)).toBe("AAD");
});

test("stands the field above the card on a phone, and both over an open keyboard", async ({ page, viewport }, info) => {
  test.skip(info.project.name !== "phone", "the phone's arrangement");
  await open(page);

  expect(await field(page).evaluate((input) => parseFloat(getComputedStyle(input).fontSize))).toBeGreaterThanOrEqual(16);
  const before = { field: (await field(page).boundingBox())!, card: (await card(page).boundingBox())! };
  expect(before.field.y + before.field.height).toBeLessThanOrEqual(before.card.y);
  expect(before.card.width).toBeGreaterThan(viewport!.width * 0.85);

  await field(page).tap();
  // What a keyboard leaves of the window.
  await page.setViewportSize({ width: viewport!.width, height: 500 });
  await expect(async () => {
    const [input, proof] = [(await field(page).boundingBox())!, (await card(page).boundingBox())!];
    expect(input.y).toBeGreaterThanOrEqual(0);
    expect(proof.y + proof.height).toBeLessThanOrEqual(500);
  }).toPass({ timeout: 5_000 });
});
