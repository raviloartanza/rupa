// The name of an icon (DESIGN.md, Tooltip): one capsule that fits its words, of `raised` with
// an edge of `line`, under the icon in the navbar and over it in the dock, and gone with a
// press. A theme's page brings styles of its own, which stay once it has been seen, so the
// navbar's names are read before a theme is gone into and after.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openBar, up } from "./gallery-page";

const width = (page: Page) => page.viewportSize()!.width;

/** The name an icon says, as it is drawn, and what stands about its words. */
const tip = (icon: Locator) =>
  icon.evaluate((element) => {
    const style = getComputedStyle(element, "::after");
    const measure = document.createElement("canvas").getContext("2d")!;
    measure.font = style.font;
    return {
      shown: style.display === "none" ? 0 : Number(style.opacity),
      words: measure.measureText(element.getAttribute("data-tip")!).width,
      width: parseFloat(style.width),
      height: parseFloat(style.height),
      line: parseFloat(style.lineHeight),
      top: parseFloat(style.top),
      ground: style.backgroundColor,
      ink: style.color,
      edge: `${style.borderTopWidth} ${style.borderTopColor}`,
    };
  });

/** A colour of the shell as this page draws it. */
const token = (page: Page, name: string) =>
  page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = `var(--color-${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

/** Points at each, and reads its name once it is whole. */
async function names(page: Page, icons: Locator[], side: "under" | "over") {
  const [raised, ink, line] = [await token(page, "raised"), await token(page, "ink"), await token(page, "line")];
  for (const icon of icons) {
    await icon.hover();
    await expect.poll(async () => (await tip(icon)).shown).toBe(1);
    const seen = await tip(icon);
    const name = (await icon.getAttribute("data-tip"))!;
    // A control that rests is dimmed, and its name is not: it is a capsule like any other.
    await expect(icon, `${name} is drawn whole`).toHaveCSS("opacity", "1");
    // 10 px on each side of the words and 4 over and under them, and an edge of 1.
    expect(seen.width, `${name}: as wide as its words`).toBeGreaterThanOrEqual(seen.words + 21);
    expect(seen.width, `${name}: and no wider`).toBeLessThanOrEqual(seen.words + 24);
    expect(seen.height, `${name}: its words and 4 around them`).toBeCloseTo(seen.line + 10, 0);
    expect(seen.ground, name).toBe(raised);
    expect(seen.ink, name).toBe(ink);
    expect(seen.edge, name).toBe(`1px ${line}`);
    if (side === "under") expect(seen.top, `${name} stands under its icon`).toBeGreaterThan(44);
    else expect(seen.top, `${name} stands over its icon`).toBeLessThan(0);
    await page.mouse.move(width(page) / 2, 450);
  }
}

const bar = (page: Page) => page.locator(".navbar");
/** Back from a theme's page, once the way back has ended and the bar is to be reached. */
async function back(page: Page) {
  await page.goBack();
  await expect(page.locator('.gallery[data-view="grid"]:not([data-flying]) > .navbar:not([inert])')).toBeAttached();
}
const dock = (page: Page) => page.getByRole("group", { name: "Theme dock" });
const ICONS = ["Pick for me", "How it works", "Pause previews", "Mode"];

for (const mode of ["light", "dark"] as const) {
  test(`says each icon's name in a capsule that fits it, in the navbar and the dock, in mode ${mode}`, async ({ page }) => {
    test.skip(width(page) < 1024, "a finger points at nothing: a name is said to a pointer and to the keyboard");
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/");
    const navbar = async () => {
      await openBar(page);
      await names(
        page,
        ICONS.map((name) => bar(page).getByRole("button", { name, exact: true })),
        "under",
      );
    };
    await navbar();

    await page.getByRole("list", { name: "Themes" }).locator('a[data-slug="kinetic-type"]').click();
    await up(page);
    await names(
      page,
      [
        dock(page).getByRole("link", { name: "Back to the gallery" }),
        dock(page).getByRole("button", { name: "Default look" }),
        dock(page).getByRole("button", { name: "Close the dock" }),
        dock(page).locator(".disc-own"),
      ],
      "over",
    );
    await dock(page).getByRole("button", { name: "Close the dock" }).click();
    await expect(page.getByRole("button", { name: "Open the dock" })).toBeVisible();
    await names(page, [page.getByRole("button", { name: "Open the dock" })], "over");
    await page.getByRole("button", { name: "Open the dock" }).click();

    await back(page);
    await navbar();
  });
}

test("lets a name go with a press, until the pointer comes again", async ({ page }) => {
  test.skip(width(page) < 1024, "the navbar's names are a laptop's");
  await page.goto("/");
  await openBar(page);
  const icon = bar(page).getByRole("button", { name: /previews/ });
  await icon.hover();
  await expect.poll(async () => (await tip(icon)).shown).toBe(1);
  await page.mouse.down();
  await page.mouse.up();
  await expect.poll(async () => (await tip(icon)).shown).toBe(0);
  await page.mouse.move(700, 600);
  await openBar(page);
  await icon.hover();
  await expect.poll(async () => (await tip(icon)).shown).toBe(1);
});

test("says no name where the window is as wide as a laptop's and as low as a phone lying down", async ({ page }) => {
  test.skip(width(page) < 1024, "the window is set here");
  await page.setViewportSize({ width: 1100, height: 480 });
  await page.goto("/");
  await page.getByRole("list", { name: "Themes" }).locator('a[data-slug="kinetic-type"]').click();
  await up(page);
  await back(page);
  await openBar(page);
  const icon = bar(page).getByRole("button", { name: "Mode", exact: true });
  await icon.hover();
  await expect.poll(async () => (await tip(icon)).shown).toBe(1);
});
