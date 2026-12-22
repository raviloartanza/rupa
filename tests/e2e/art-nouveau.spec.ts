import { expect, test, type Page } from "@playwright/test";

// What Art Nouveau does: one line grows down the page as far as the visitor has come and no word
// lies under it, a flower opens where the visitor is, the flask fills drop by drop, and under
// reduced motion the whole plant is there from the start.
const open = async (page: Page, view = "landing") => {
  await page.goto(`/frame/art-nouveau/${view}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

/** How much of the line has grown, from 0 to 1. */
const grown = (page: Page) => page.locator(".stem").evaluate((stem: SVGPathElement) => 1 - parseFloat(stem.style.strokeDashoffset) / stem.getTotalLength());
const scrollTo = (page: Page, selector: string) => page.locator(selector).evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));

test("grows the line as far as the visitor has come, and never draws it back", async ({ page }) => {
  await open(page);
  await expect(page.locator(".stem")).toHaveCount(1);
  await expect.poll(() => grown(page)).toBeGreaterThan(0);
  const first = await grown(page);
  expect(first).toBeLessThan(0.6);
  await scrollTo(page, "#year");
  await expect.poll(() => grown(page)).toBeGreaterThan(first + 0.2);
  const further = await grown(page);
  await scrollTo(page, "#top");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await grown(page)).toBeGreaterThan(further - 0.02);
});

test("opens each flower the line reaches, the one in the middle of the screen widest", async ({ page }) => {
  await open(page);
  const flowers = page.locator(".vine .flower");
  await expect(flowers).toHaveCount(10);
  await expect(flowers.last()).not.toHaveAttribute("data-open", "");
  await scrollTo(page, "#year");
  await expect(page.locator(".vine .flower[data-here]")).toHaveCount(1);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await expect(page.locator(".vine .flower[data-open]")).toHaveCount(10);
});

test("lays the line and its curls over no word, and adds no scroll with them", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator(".stem")).toHaveCount(1);
  await expect(page.locator(".curl")).toHaveCount(2);
  const covered = () =>
    page.evaluate(() => {
      const stem = document.querySelector<SVGPathElement>(".stem")!;
      const origin = document.querySelector(".vine")!.getBoundingClientRect();
      const points = Array.from({ length: Math.ceil(stem.getTotalLength() / 4) }, (_, i) => stem.getPointAtLength(i * 4));
      const words = document.createTreeWalker(document.querySelector(".landing")!, NodeFilter.SHOW_TEXT);
      const hit: string[] = [];
      while (words.nextNode()) {
        const node = words.currentNode;
        if (!node.textContent?.trim() || node.parentElement?.closest(".visually-hidden, svg")) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const curls = [...document.querySelectorAll(".curl")].map((curl) => curl.getBoundingClientRect());
        const under = [...range.getClientRects()].some(
          (box) =>
            points.some(({ x, y }) => x + origin.left > box.left && x + origin.left < box.right && y + origin.top > box.top + 3 && y + origin.top < box.bottom - 3) ||
            curls.some((curl) => curl.right > box.left && curl.left < box.right && curl.bottom > box.top + 3 && curl.top < box.bottom - 3),
        );
        if (under) hit.push(node.textContent.trim());
      }
      return hit;
    });
  await expect.poll(covered).toEqual([]);
  await expect(page.locator(".vine")).toHaveCSS("pointer-events", "none");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const withLine = await height();
  await page.locator(".vine").evaluate((svg) => svg.remove());
  expect(await height()).toBe(withLine);
});

test("fills the flask drop by drop, and takes a name for the label", async ({ page }) => {
  await open(page);
  const blend = page.locator(".flask figcaption");
  await expect(blend).toContainText("4 drops, mostly iris.");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Add a drop of Tuberose" }).click();
  await expect(blend).toContainText("7 drops, mostly tuberose.");
  await expect(blend).toContainText("€ 61");
  await expect(page.locator(".pour")).toHaveCount(4);
  await page.getByLabel("Name for the label").fill("Noor");
  await page.getByRole("button", { name: "Send a vial" }).click();
  await expect(page.locator(".answer")).toHaveText("Noted, Noor. A vial of your blend leaves on Monday.");
});

test("shows the whole plant at once under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect.poll(() => grown(page)).toBe(1);
  await expect(page.locator(".vine .flower[data-open]")).toHaveCount(10);
  await expect(page.locator(".vine [data-here]")).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("bends the two series of the chart into flowing lines", async ({ page }) => {
  await open(page, "app");
  const lines = page.locator(".chart-line");
  await expect(lines).toHaveCount(2);
  for (const series of ["1", "2"]) await expect(page.locator(`.chart-line[data-series="${series}"]`)).toHaveAttribute("d", /^M[\d. ]+C/);
});
