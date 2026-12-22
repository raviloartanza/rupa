import { expect, test, type Page } from "@playwright/test";
import { toldApart } from "./pixels";

// What Terminal's landing page does: it answers to typed commands, and its own panes work.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/terminal/${view}`);
  await page.waitForLoadState("networkidle");
};

const line = (page: Page) => page.getByRole("textbox", { name: "Command line" });
const output = (page: Page) => page.locator("[data-shell-out]");

const run = async (page: Page, command: string) => {
  await line(page).fill(command);
  await line(page).press("Enter");
};

/** Whether a section has reached the top half of the window. */
const reached = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((section) => section.getBoundingClientRect().top < window.innerHeight / 2 && section.getBoundingClientRect().bottom > window.innerHeight / 2);

test("lists its commands when asked for help", async ({ page }) => {
  await open(page);
  await run(page, "help");
  for (const command of ["jobs", "add", "man", "plans"]) await expect(output(page)).toContainText(command);
});

test("empties its output at a press elsewhere, with nothing to type", async ({ page }) => {
  await open(page);
  await run(page, "help");
  await expect(output(page)).toContainText("plans");
  await page.locator("h1").click();
  await expect(output(page)).toBeEmpty();
});

test("goes to the pane a typed command names, and marks its window", async ({ page }) => {
  await open(page);
  await run(page, "man");
  await expect.poll(() => reached(page, "man")).toBe(true);
  await expect(page.locator('.tmux-windows a[href="#man"]')).toHaveAttribute("aria-current", "true");
});

test("says so when a command is unknown, and shows what was typed as text only", async ({ page }) => {
  await open(page);
  await run(page, '<img src=x onerror="alert(1)">');
  await expect(output(page)).toContainText("command not found");
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
});

test("types the command of a pressed window into its line before running it", async ({ page }) => {
  await open(page);
  await line(page).evaluate((input: HTMLInputElement) => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const value = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
    Object.defineProperty(input, "value", {
      get: () => value.get!.call(input),
      set: (next: string) => (seen.push(next), value.set!.call(input, next)),
    });
  });
  await page.locator('.tmux-windows a[href="#plans"]').click();
  await expect.poll(() => reached(page, "plans")).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen.slice(0, 5))).toEqual(["p", "pl", "pla", "plan", "plans"]);
});

test("is reached by the slash key, completes with Tab, and keeps a history", async ({ page, hasTouch }) => {
  test.skip(hasTouch, "a finger taps the line");
  await open(page);
  await page.keyboard.press("/");
  await expect(line(page)).toBeFocused();
  await page.keyboard.type("pl");
  await page.keyboard.press("Tab");
  await expect(line(page)).toHaveValue("plans");
  await page.keyboard.press("Enter");
  await expect(line(page)).toHaveValue("");
  await page.keyboard.press("ArrowUp");
  await expect(line(page)).toHaveValue("plans");
});

// A shortcut of one printing character must be one a reader can turn off (WCAG 2.1.4).
test("lets the slash shortcut be turned off, and on again", async ({ page, hasTouch }) => {
  test.skip(hasTouch, "a finger has no slash key");
  await open(page);
  await run(page, "keys");
  await expect(output(page)).toContainText("off");
  await line(page).blur();
  await page.keyboard.press("/");
  await expect(line(page)).not.toBeFocused();
  await run(page, "keys");
  await expect(output(page)).toContainText("on");
  await line(page).blur();
  await page.keyboard.press("/");
  await expect(line(page)).toBeFocused();
});

test("opens a job's output, and narrows the log to what went wrong", async ({ page }) => {
  await open(page);
  const job = page.getByRole("button", { name: /send-invoices/ });
  await job.click();
  await expect(job).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("no answer from the mail relay")).toBeVisible();
  await page.getByRole("button", { name: /^failed/ }).click();
  await expect(page.locator(".log > li")).toHaveCount(1);
});

test("writes the crontab line from what is chosen", async ({ page }) => {
  await open(page);
  const written = page.locator(".crontab output");
  await expect(written).toContainText("0 2 * * *");
  await page.getByRole("radio", { name: "every hour" }).check();
  await expect(written).toContainText("0 * * * *");
  await page.getByRole("textbox", { name: "Job name" }).fill("sync photos!");
  await expect(written).toContainText("stillwake run sync-photos --");
});

test("works out what a plan costs", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: /^team/ }).check();
  await expect(page.locator(".plan-chosen output")).toContainText("$12 a month");
});

test("pauses the turning torus at a press, and turns it again at the next", async ({ page }) => {
  await open(page);
  const torus = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(torus).toHaveAttribute("data-live", "");
  await torus.click();
  await expect(torus).toHaveAttribute("aria-pressed", "true");
  const first = await torus.screenshot();
  await page.waitForTimeout(400);
  expect((await torus.screenshot()).equals(first)).toBe(true);
  await torus.click();
  await expect(torus).toHaveAttribute("aria-pressed", "false");
});

test("prints a list line by line once it is in sight", async ({ page }) => {
  await page.addInitScript(() => document.addEventListener("animationstart", (event) => document.documentElement.setAttribute(`data-ran-${event.animationName}`, ""), true));
  await open(page);
  await expect(page.locator(".log")).not.toHaveAttribute("data-printed", "");
  await page.locator(".log").scrollIntoViewIfNeeded();
  await expect(page.locator(".log")).toHaveAttribute("data-printed", "");
  await expect(page.locator("html")).toHaveAttribute("data-ran-term-print", "");
});

test("tells the open job and the chosen plan at 3:1 or more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const job = page.locator(".job").nth(1);
  expect(await toldApart(job, () => job.evaluate((element) => element.setAttribute("aria-expanded", "true"))), "the open job").toBeGreaterThan(60);
  const plan = page.locator(".plan").nth(2);
  expect(await toldApart(plan, () => plan.locator("input").evaluate((input: HTMLInputElement) => (input.checked = true))), "the chosen plan").toBeGreaterThan(60);
});

test("shows the time in its status line", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T09:07:00"));
  for (const view of ["landing", "app"]) {
    await open(page, view);
    await expect(page.locator("[data-clock]")).toHaveText("09:07");
  }
});
