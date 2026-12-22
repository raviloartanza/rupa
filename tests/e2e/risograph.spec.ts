import { expect, test, type Page } from "@playwright/test";

// What Risograph does: two inks that overprint by a blend the tone decides, a press that pulls a
// poster drum by drum, parts that are printed as they are reached, a second drum the mouse pushes,
// a planet that is printed again when pressed and not when dragged, and all of it at rest under
// reduced motion.
const open = async (page: Page, query = "") => {
  await page.goto(`/frame/risograph/landing${query}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

/** How the first ink lies over the second in the headline: what it says, and by which blend. */
const overprint = (page: Page) =>
  page.locator(".hero .display").evaluate((heading) => {
    const over = getComputedStyle(heading, "::after");
    return { says: over.content, blend: over.mixBlendMode, inks: [getComputedStyle(heading).color, over.color] };
  });

/** Where the second drum lands, as motion.js has written it. */
const lands = (page: Page) => page.evaluate(() => parseFloat(document.body.style.getPropertyValue("--reg-x")));

test("strikes the headline with both inks, multiplied on paper and screened on black card", async ({ page }) => {
  await open(page);
  const paper = await overprint(page);
  expect(paper.says).toContain("Look up from level six.");
  expect(paper.blend).toBe("multiply");
  expect(paper.inks[0]).not.toBe(paper.inks[1]);
  await open(page, "?base=card");
  await expect.poll(async () => (await overprint(page)).blend).toBe("screen");
});

test("pulls a poster, drum by drum", async ({ page }) => {
  await open(page);
  const sheet = page.locator(".sheet");
  await page.getByRole("button", { name: "Meteors" }).click();
  await expect(sheet).toHaveAttribute("data-sky", "meteors");
  await page.getByRole("button", { name: "Pull a print" }).click();
  await expect(page.locator(".pull")).toContainText("Print 1 of 50.");
  await page.getByRole("button", { name: "Drum one" }).click();
  await expect(page.getByRole("img", { name: "Poster: Meteors, drum two" })).toBeVisible();
  await expect(sheet.locator('.run[data-drum="one"]')).toBeHidden();
  await page.getByRole("button", { name: "Drum two" }).click();
  await expect(page.locator(".pull")).toContainText("Both drums are off. The paper stays blank.");
  await page.getByRole("button", { name: "Drum two" }).click();
  await page.getByRole("slider", { name: /Slip between the drums/ }).fill("20");
  await expect(sheet).toHaveAttribute("style", /--off:\s*20/);
});

test("saves a chair", async ({ page }) => {
  await open(page);
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Which Saturday").selectOption("16");
  await page.getByRole("button", { name: "Save my chair" }).click();
  await expect(page.locator(".answer")).toHaveText("Saved, Sam: Saturday 16 January, 20:00. Take the lift to six.");
});

test("prints each part once it is reached", async ({ page }) => {
  await open(page);
  const last = page.locator(".come");
  await expect(last).toHaveAttribute("data-print", "off");
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveAttribute("data-print", "on");
});

test("lets the mouse push the second drum, and brings it to rest", async ({ page, isMobile }) => {
  test.skip(isMobile, "a finger does not hover");
  await open(page);
  const { width } = page.viewportSize()!;
  await page.mouse.move(width - 10, 300);
  await expect.poll(() => lands(page)).toBeGreaterThan(6);
  await page.mouse.move(10, 300);
  await expect.poll(() => lands(page)).toBeLessThan(2);
  // At rest: two looks a moment apart find it in the same place.
  await expect
    .poll(async () => {
      const first = await lands(page);
      await page.waitForTimeout(250);
      return Math.abs((await lands(page)) - first);
    })
    .toBeLessThan(0.1);
});

test("prints the planet again when it is pressed, and not at the end of a drag", async ({ page }) => {
  await open(page);
  const stage = page.locator("[data-object]");
  await page.keyboard.press("Shift");
  await expect(stage).toHaveAttribute("data-live", "");
  // While a print runs, only the ink already across the sheet is there.
  const inked = () =>
    stage.locator("canvas").evaluate(
      (canvas: HTMLCanvasElement) =>
        new Promise<number>((resolve) =>
          requestAnimationFrame(() => {
            const copy = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }).getContext("2d")!;
            copy.drawImage(canvas, 0, 0, 64, 64);
            resolve(copy.getImageData(0, 0, 64, 64).data.filter((value, i) => i % 4 === 3 && value > 40).length);
          }),
        ),
    );
  await expect.poll(inked).toBeGreaterThan(400);
  const whole = await inked();
  await stage.click();
  await expect.poll(inked, { intervals: [30] }).toBeLessThan(whole * 0.7);
  await expect.poll(inked).toBeGreaterThan(whole * 0.8);

  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  for (let look = 0; look < 4; look++) expect(await inked()).toBeGreaterThan(whole * 0.7);
});

test("prints everything at once and keeps still under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("[data-print='off']")).toHaveCount(0);
  await page.mouse.move(5, 5);
  await page.getByRole("button", { name: "Pull a print" }).click();
  expect(await page.evaluate(() => document.body.style.getPropertyValue("--reg-x"))).toBe("");
  expect(await page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length)).toBe(0);
});

test("prints a ticket as the chair is asked for", async ({ page }) => {
  await open(page);
  const ticket = page.locator(".stub");
  await ticket.scrollIntoViewIfNeeded();
  await expect(ticket.locator(".date")).toHaveText("09");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Which Saturday").selectOption("16");
  await expect(ticket.locator(".holder")).toHaveAttribute("data-ink", "Sam");
  await expect(ticket.locator(".date")).toHaveText("16");
  await expect(ticket).toHaveAttribute("data-shape", "half");
});

test("prints the sheet of a night chosen in the programme", async ({ page }) => {
  await open(page);
  await expect(page.locator(".sheet")).toHaveAttribute("data-sky", "jupiter");
  const pick = page.getByRole("button", { name: "Print 16 January" });
  await pick.click();
  await expect(pick).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#press")).toBeFocused();
  // The whole sheet, on a phone too, where it lies under the keys.
  await expect(page.getByRole("img", { name: "Poster: Half Moon, drum one and drum two" })).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator(".sheet")).toContainText("16 January, 20:00");
  // One choice, everywhere: the request and its ticket are for the same night.
  await expect(page.getByLabel("Which Saturday")).toHaveValue("16");
  await expect(page.locator(".stub .date")).toHaveText("16");
});

test("keeps the shapes of the desk clear of its figures", async ({ page }) => {
  await page.goto("/frame/risograph/app");
  await page.waitForLoadState("networkidle");
  const room = await page.locator(".figure").evaluateAll((figures) =>
    figures.map((figure) => {
      const shape = getComputedStyle(figure, "::before");
      const top = figure.getBoundingClientRect().top + parseFloat(getComputedStyle(figure).paddingTop);
      return {
        floats: shape.position === "absolute",
        below: figure.querySelector(".figure-value")!.getBoundingClientRect().top - (top + parseFloat(shape.height)),
        beside: parseFloat(getComputedStyle(figure.querySelector(".figure-label")!).paddingRight) - parseFloat(shape.width),
      };
    }),
  );
  expect(room).toHaveLength(4);
  // Side by side, the numbers stand on one line, whatever shape is beside their label.
  const tops = await page.locator(".figure-value").evaluateAll((values) => values.map((value) => Math.round(value.getBoundingClientRect().top)));
  expect(tops[0]).toBe(tops[1]);
  expect(tops[2]).toBe(tops[3]);
  for (const { floats, below, beside } of room) {
    expect(floats).toBe(false);
    expect(below).toBeGreaterThanOrEqual(0);
    expect(beside).toBeGreaterThanOrEqual(0);
  }
});
