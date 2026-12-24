// Object Stage's own page: what the visitor does with the lamp, and what the page answers.
// No graphics card is claimed, so the still stands where the scene would and this is quick.
import { expect, test } from "@playwright/test";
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
