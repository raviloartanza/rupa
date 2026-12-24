// Object Stage's own page: what the visitor does with the lamp, and what the page answers.
// No graphics card is claimed, so the still stands where the scene would and this is quick.
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { ready } from "./frame-page";

test.beforeEach(async ({ page }) => {
  await page.goto("/frame/object-stage");
  await ready(page);
});

test("dims the page with the lamp, down to one line of text", async ({ page }) => {
  const root = page.locator("html");
  const level = () => root.evaluate((element) => element.style.getPropertyValue("--level"));
  const light = page.getByRole("slider", { name: "Light" });

  await light.fill("15");
  await expect(page.locator("[data-shown]")).toHaveText("15%");
  expect(await level()).toBe("0.15");
  await expect(root).not.toHaveAttribute("data-ember", /.*/);

  await light.fill("0");
  expect(await level()).toBe("0");
  await expect(root).toHaveAttribute("data-ember", "");
});

test("follows the choice of finish and shade, into the price, the still, and the bag", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.getByRole("button", { name: "Blackened", exact: true }).click();
  await page.getByRole("button", { name: "Globe", exact: true }).click();
  await expect(page.locator("[data-total]")).toHaveText("€480");
  await expect(page.locator('[data-still-shade="globe"]')).toHaveCSS("display", "inline");
  await expect(page.locator('[data-still-shade="dome"]')).toHaveCSS("display", "none");

  await page.getByRole("button", { name: "Put it in the bag" }).click();
  const bag = page.getByRole("dialog", { name: "Your bag" });
  await expect(bag).toContainText("Blackened, globe shade");
  await expect(bag).toContainText("€480");
  await expect(page.locator("[data-count]")).toHaveText("1");
  await bag.getByRole("button", { name: "Keep looking" }).click();
  await expect(bag).toBeHidden();
  expect(errors).toEqual([]);
});

test("moves along its tabs with the arrow keys, and says what an address lacks", async ({ page }) => {
  await page.getByRole("tab", { name: "Measures" }).focus();
  await page.keyboard.press("ArrowRight");
  const care = page.getByRole("tab", { name: "Care" });
  await expect(care).toBeFocused();
  await expect(care).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Care" })).toBeVisible();

  const email = page.getByRole("textbox", { name: "Email for the news from the bench" });
  await email.fill("noor@example.com");
  await page.getByRole("button", { name: "Pin the ticket" }).click();
  await expect(email).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByText("Pinned. We write to you when it is on the bench.")).toBeVisible();

  await email.fill("noor");
  await page.getByRole("button", { name: "Pin the ticket" }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
});

// A control already in view takes the focus without a scroll, and no scroll means no rising.
test("shows a section that holds the focus before it has risen", async ({ page }) => {
  const section = page.locator("form.ticket");
  await expect(section).toHaveCSS("opacity", "0");

  await page.getByRole("textbox", { name: "Name under the foot" }).evaluate((field: HTMLElement) => field.focus({ preventScroll: true }));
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

// The shared checklist: each control looks different pointed at, pressed, and disabled. Each is
// photographed in its own box, so that a control which only moves does not count as changed.
test("answers the pointer on every control, and shows one that is not to be had", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop", "a pointer that hovers");
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });

  const controls = [
    ".brand",
    "nav .link:not([aria-current])",
    "header .button",
    "[data-add]",
    '.segment[aria-pressed="true"]',
    '.segment[aria-pressed="false"]',
    ".round",
    '.swatch[aria-pressed="true"]',
    '.swatch[aria-pressed="false"]',
    ".dim",
    ".select",
    "[data-email]",
    ".checkbox",
    ".switch",
    '[role="tab"][aria-selected="true"]',
    '[role="tab"][aria-selected="false"]',
  ];
  const alike: string[] = [];
  for (const selector of controls) {
    const control = page.locator(selector).first();
    await control.scrollIntoViewIfNeeded();
    const take = () => control.screenshot({ animations: "disabled" });
    const differs = async (state: string, rest: Buffer) => (await changed(rest, await take())) < 30 && alike.push(`${selector} ${state}`);

    await page.mouse.move(0, 0);
    const rest = await take();
    const box = (await control.boundingBox())!;
    // The dimmer is taken by its thumb, at 70% of the rail, so that the press leaves the light as it is.
    await page.mouse.move(box.x + (selector === ".dim" ? 11 + (box.width - 22) * 0.7 : box.width / 2), box.y + box.height / 2);
    await differs("pointed at", rest);
    await page.mouse.down();
    await differs("pressed", rest);
    // Let go elsewhere, so that nothing is pressed through: the dimmer where it is, so that it is not dragged.
    if (selector !== ".dim") await page.mouse.move(0, 0);
    await page.mouse.up();
    await page.keyboard.press("Escape"); // a list a press has opened
    await control.evaluate((element: HTMLElement) => element.blur());

    if (await control.evaluate((element) => element.matches("a"))) continue;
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
