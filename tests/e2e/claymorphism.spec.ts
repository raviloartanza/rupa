import { expect, test } from "@playwright/test";
import { toldApart } from "./pixels";

// What Claymorphism's landing page does with its own content.
test.beforeEach(async ({ page }) => {
  await page.goto("/frame/claymorphism/landing");
  await page.waitForLoadState("networkidle");
});

test("pays a pressed chore into the total, and takes it out again", async ({ page }) => {
  const chore = page.getByRole("button", { name: /Walk the dog/ });
  const total = page.locator(".tally-total");
  await expect(total).toHaveText("$2.50");
  await chore.click();
  await expect(chore).toHaveAttribute("aria-pressed", "true");
  await expect(total).toHaveText("$5.00");
  await chore.click();
  await expect(total).toHaveText("$2.50");
});

test("fills beads toward the goal and stops when it is reached", async ({ page }) => {
  const add = page.getByRole("button", { name: "Add $6 from this week" });
  await expect(page.locator(".bead[data-filled]")).toHaveCount(12);
  for (let press = 0; press < 4; press++) await add.click();
  await expect(page.locator(".bead[data-filled]")).toHaveCount(20);
  await expect(page.locator(".goal-amount")).toHaveText("$60 of $60");
  await expect(add).toBeDisabled();
});

test("squashes the box whose number changed", async ({ page }) => {
  const total = page.locator(".tally-total");
  // Noted as it is asked for: a busy machine may look only after the squash has ended.
  await total.evaluate((element: HTMLElement) => {
    const animate = element.animate.bind(element);
    element.animate = (...args: Parameters<Element["animate"]>) => ((element.dataset.squashed = ""), animate(...args));
  });
  await page.getByRole("button", { name: /Walk the dog/ }).click();
  await expect(total).toHaveAttribute("data-squashed", "");
});

test("tells every level at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  const hide = (selector: string) => () => page.locator(selector).evaluate((element: HTMLElement) => (element.style.visibility = "hidden"));
  for (const at of [1, 2, 3]) {
    const jar = page.locator(`.jar-row li:nth-child(${at}) .jar-glass`);
    expect(await toldApart(jar, hide(`.jar-row li:nth-child(${at}) .jar-fill`)), `jar ${at}`).toBeGreaterThan(60);
  }
  expect(await toldApart(page.locator(".meter"), hide(".meter-fill")), "the meter").toBeGreaterThan(60);
  const bead = page.locator(".bead").first();
  expect(await toldApart(bead, () => bead.evaluate((element) => element.removeAttribute("data-filled"))), "a bead").toBeGreaterThan(60);
});

test("keeps one accent action in sight", async ({ page }) => {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let top = 0; top < height; top += 200) {
    await page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), top);
    const inSight = await page.locator(".button-primary").evaluateAll(
      (buttons) => buttons.filter((button) => button.getBoundingClientRect().bottom > 0 && button.getBoundingClientRect().top < window.innerHeight).length,
    );
    expect(inSight, `scrolled to ${top}`).toBeLessThanOrEqual(1);
  }
});

test("keeps the dent its full time when a time is written in seconds", async ({ page }) => {
  await page.evaluate(() => document.documentElement.style.setProperty("--duration-hold", ".7s"));
  const chip = page.getByRole("button", { name: /Water the plants/ });
  await chip.click();
  await page.waitForTimeout(200);
  await expect(chip).toHaveAttribute("data-dent", "");
  await expect(chip).not.toHaveAttribute("data-dent", "", { timeout: 2000 });
});

test("pops the beads only once they are in sight", async ({ page }) => {
  await page.addInitScript(() => document.addEventListener("animationstart", (event) => document.documentElement.setAttribute(`data-ran-${event.animationName}`, ""), true));
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await expect(page.locator("html")).not.toHaveAttribute("data-ran-clay-pop", "");
  await page.locator(".beads").scrollIntoViewIfNeeded();
  await expect(page.locator("html")).toHaveAttribute("data-ran-clay-pop", "");
});

test("pops a tick in", async ({ page }) => {
  await page.goto("/frame/claymorphism/app");
  await page.waitForLoadState("networkidle");
  const box = page.locator("tbody .check-box").first();
  await box.evaluate((element) => element.addEventListener("transitionrun", (event) => (event as TransitionEvent).pseudoElement === "::before" && (element.dataset.popped = "")));
  await box.click();
  await expect(box).toHaveAttribute("data-popped", "");
});

test("keeps the closing card's balls clear of its words on a phone", async ({ page, viewport }) => {
  test.skip(viewport!.width >= 768, "the balls only crowd a narrow card");
  const under = await page.locator(".close-card").evaluate((card) => {
    const frame = card.getBoundingClientRect();
    const words = [...card.querySelectorAll("h2, p, a")].flatMap((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return element.tagName === "A" ? [element.getBoundingClientRect()] : [...range.getClientRects()];
    });
    return ["::before", "::after"].filter((ball) => {
      const style = getComputedStyle(card, ball);
      const radius = parseFloat(style.width) / 2;
      const [x, y] = [frame.left + parseFloat(style.left) + radius, frame.top + parseFloat(style.top) + radius];
      return words.some((box) => Math.hypot(x - Math.max(box.left, Math.min(x, box.right)), y - Math.max(box.top, Math.min(y, box.bottom))) < radius);
    });
  });
  expect(under).toEqual([]);
});
