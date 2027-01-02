// The shell's icons (DESIGN.md, Icons): Lucide's, as drawn, one size and one stroke, and each
// moving only as a whole, the answer to its button.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openBar } from "./gallery-page";
import { slow } from "./motion-page";

const laptop = (page: Page) => page.viewportSize()!.width >= 1024;
const bar = (page: Page) => page.locator(".navbar");
const pauseButton = (page: Page) => bar(page).getByRole("button", { name: /^(Pause|Play) previews$/ });

/** The drawings of a sign at a moment of their change: how much of each is seen, and where. */
const melting = (sign: Locator, part: number) =>
  sign.evaluate((melt, part) => {
    for (const one of melt.getAnimations({ subtree: true })) {
      one.pause();
      one.currentTime = part * Number(one.effect!.getComputedTiming().duration);
    }
    return [...melt.children].map((drawing) => {
      const box = drawing.getBoundingClientRect();
      return { seen: Number(getComputedStyle(drawing).opacity), x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
  }, part);

test("draws every icon of the gallery and of a theme's page as Lucide does, one size and one stroke", async ({ page }) => {
  for (const address of ["/", "/themes/kinetic-type"]) {
    await page.goto(address);
    await expect(page.locator(address === "/" ? ".navbar svg.lucide" : ".dock svg.lucide").first()).toBeAttached();
    // Each svg of the shell is Lucide's, or one of the drawings of "How it works".
    expect(await page.locator("body svg:not(.lucide, [data-drawing])").count(), address).toBe(0);
    const drawn = await page.locator("body svg.lucide").evaluateAll((icons) =>
      icons.map((icon) => ({
        size: `${icon.getAttribute("width")}${icon.classList.contains("lucide-pencil") ? " pencil" : ""}`,
        stroke: icon.getAttribute("stroke-width"),
        // The stroke is the same 2 px at any size.
        held: [...icon.children].every((line) => line.getAttribute("vector-effect") === "non-scaling-stroke"),
      })),
    );
    for (const icon of drawn) {
      expect(icon.size, address).toMatch(/^(20|14 pencil)$/);
      expect([icon.stroke, icon.held], address).toEqual(["2", true]);
    }
  }
});

test("melts a pause into a play where it stands, and is never without one", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  const pause = pauseButton(page);
  const sign = pause.locator(".melt");
  await expect(sign.locator("[data-now]")).toHaveClass(/lucide-pause/);
  await slow(page);
  await pause.click();
  await expect(sign.locator("[data-now]")).toHaveClass(/lucide-play/);
  await expect.poll(() => sign.evaluate((melt) => melt.getAnimations({ subtree: true }).length)).toBeGreaterThan(0);
  for (const part of [0, 0.25, 0.5, 0.75, 1]) {
    const [was, now] = await melting(sign, part);
    // As much of one comes as of the other goes, about one middle.
    expect(was.seen + now.seen, `at ${part}`).toBeCloseTo(1, 1);
    expect(Math.abs(was.x - now.x) + Math.abs(was.y - now.y), `at ${part}`).toBeLessThan(1);
  }
});

test("turns the die by one face with each pick", async ({ page }) => {
  await page.goto("/");
  await openBar(page);
  const pick = page.getByRole("button", { name: "Pick for me" });
  await expect(pick.locator("svg.lucide-dice-5")).toHaveCSS("rotate", "0deg");
  await pick.click();
  await expect(pick.locator("svg.lucide-dice-5")).toHaveCSS("rotate", "90deg");
});

test("turns the dock's arrow over as it closes, and back as it opens", async ({ page }) => {
  await page.goto("/themes/kinetic-type");
  const arrow = page.locator(".dock .show > svg.lucide-chevron-down");
  await expect(page.locator(".dock[data-placed]:not([data-moving])")).toBeAttached();
  await page.getByRole("button", { name: "Close the dock" }).click();
  await expect(arrow).toHaveCSS("rotate", "180deg");
  await page.getByRole("button", { name: "Open the dock" }).click();
  await expect(arrow).toHaveCSS("rotate", "none");
});

test("changes a sign at once where less motion is asked for", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await openBar(page);
  const pause = pauseButton(page);
  const sign = pause.locator(".melt");
  const was = await sign.locator("[data-now]").getAttribute("class");
  await pause.click();
  await expect(sign.locator("[data-now]")).not.toHaveAttribute("class", was!);
  expect(await sign.evaluate((melt) => melt.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(sign.locator("[data-now]")).toHaveCSS("opacity", "1");
});

test("ticks once the prompt is on the clipboard", async ({ page, context }) => {
  test.skip(!laptop(page), "one window of it is enough");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/themes/kinetic-type");
  const copy = page.getByRole("button", { name: "Copy prompt" });
  const sign = page.locator(".action.copy .melt");
  await expect(sign.locator("[data-now]")).toHaveClass(/lucide-copy/);
  await copy.click();
  await expect(sign.locator("[data-now]")).toHaveClass(/lucide-check/);
  await expect(sign.locator("[data-now]")).toHaveCSS("opacity", "1");
});
