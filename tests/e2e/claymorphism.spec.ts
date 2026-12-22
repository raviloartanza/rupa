import { expect, test } from "@playwright/test";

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
