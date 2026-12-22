import { expect, test, type Page } from "@playwright/test";

// What Glassmorphism does: a page that dives, with a gauge that follows; panes that frost over when
// reached and take the tint of the animal beneath them; a lens dragged or called through a tank;
// open water that flashes where it is tapped; tickets that add up; and a solid, still form for
// those who ask for less.
const open = async (page: Page) => {
  await page.goto("/frame/glassmorphism/landing");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

const scrollTo = (page: Page, top: number) => page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), top);

const frost = (page: Page, selector: string) => page.locator(selector).first().evaluate((pane) => getComputedStyle(pane).backdropFilter);

test("dives: the gauge counts the metres as the page goes down", async ({ page }) => {
  await open(page);
  const depth = page.locator("[data-depth]");
  await expect(depth).toHaveText("0 m");
  await scrollTo(page, 100_000);
  await expect(depth).toHaveText("4,000 m");
  await expect.poll(() => page.locator(".gauge").evaluate((gauge) => (gauge as HTMLElement).style.getPropertyValue("--depth"))).toBe("1.000");
});

test("frosts a pane when it is reached, and tints it from the animal beneath", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Shift");
  const tickets = page.locator(".ticket");
  await expect(tickets).toHaveAttribute("data-glass", "off");
  await tickets.scrollIntoViewIfNeeded();
  await expect(tickets).not.toHaveAttribute("data-glass", "off");
  expect(await frost(page, ".ticket")).toContain("blur(");
  // Put an animal right under it: the pane takes its light.
  await page.locator(".creature.s2").evaluate((animal) => {
    const box = document.querySelector(".ticket")!.getBoundingClientRect();
    Object.assign((animal as HTMLElement).style, { position: "fixed", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, translate: "none" });
    for (const other of document.querySelectorAll<HTMLElement>(".creature:not(.s2)")) other.style.display = "none";
  });
  await expect(tickets).toHaveAttribute("data-tint", "b");
});

test("calls the lens to an animal, and follows a drag", async ({ page }) => {
  await open(page);
  const note = page.locator(".closer .note");
  await page.getByRole("button", { name: "Lantern fish" }).click();
  await expect(note).toContainText("belly is lit");
  await expect(page.getByRole("button", { name: "Lantern fish" })).toHaveAttribute("aria-pressed", "true");
  const tank = page.locator(".tank svg");
  await tank.scrollIntoViewIfNeeded();
  const box = (await tank.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 8, box.y + 8, { steps: 4 });
  await page.mouse.up();
  await expect(note).toContainText("Open water");
});

test("adds up the tickets and holds them", async ({ page }) => {
  await open(page);
  const form = page.locator(".ticket");
  await page.getByRole("button", { name: "Children: one more" }).click();
  await page.getByRole("button", { name: "Saturday" }).click();
  await expect(form.locator(".total output")).toHaveText("€45");
  await page.getByRole("button", { name: "Hold my tickets" }).click();
  await expect(form.locator(".answer")).toHaveText("Held for Saturday: 3 people, €45. Pay at the door.");
});

test("flashes where open water is tapped, and not on a pane", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Shift");
  await expect(page.locator("[data-object]")).toHaveAttribute("data-live", "");
  const flashes = page.locator(".flash");
  await page.locator(".foot p").scrollIntoViewIfNeeded();
  await page.locator(".foot p").click();
  await expect(flashes.first()).toBeAttached();
  await expect(flashes).toHaveCount(0);
  await page.locator(".ticket legend").click();
  await expect(flashes).toHaveCount(0);
});

test("is solid for those who ask for less transparency", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the preference is set through Chromium's protocol");
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  await open(page);
  expect(await frost(page, ".dock")).toBe("none");
});

test("holds every pane there and still under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await page.keyboard.press("Shift");
  await page.locator(".foot p").click();
  await expect(page.locator("[data-glass='off']")).toHaveCount(0);
  await expect(page.locator(".flash")).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
});

test("keeps the water behind the desk still", async ({ page }) => {
  await page.goto("/frame/glassmorphism/app");
  await page.waitForLoadState("networkidle");
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
});
