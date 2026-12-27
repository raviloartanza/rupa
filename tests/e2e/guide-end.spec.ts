// On a laptop the contents at the side of a guide stand still to the end of the page, as the
// bar at the top does on a tablet and a phone (DESIGN.md, Theme page): what a theme has under
// its guide does not push them up. They are cut from below as it comes, and the entry in force
// stays in sight above it, where it was.
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";

/** Where the contents stand from where they are held, how tall they are, and where the last
    entry stands in them. */
const seen = (page: Page) =>
  page.evaluate(() => {
    const contents = document.querySelector<HTMLElement>(".guide-contents")!;
    const last = [...contents.querySelectorAll<HTMLElement>(".guide-lists a")].at(-1)!;
    const box = contents.getBoundingClientRect(), link = last.getBoundingClientRect();
    return {
      off: Math.round(box.top - parseFloat(getComputedStyle(contents).top)) || 0,
      tall: Math.round(box.height),
      link: Math.round(link.top),
      inside: link.top >= box.top - 1 && link.bottom <= box.bottom + 1,
      marked: last.getAttribute("aria-current") === "location",
    };
  });

/** To the page's very end, once it holds still: rooms take their true heights as they come. */
const toTheEnd = (page: Page) =>
  page.evaluate(async () => {
    for (let same = 0, was = -1; same < 5; ) {
      scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      await new Promise(requestAnimationFrame);
      same = scrollY === was ? same + 1 : 0;
      was = scrollY;
    }
  });

for (const { slug } of themes) {
  test(`the contents of ${slug} stand still to the end of the page`, async ({ page }) => {
    test.skip(page.viewportSize()!.width < 1024, "a tablet and a phone have a bar at the top");
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [width, height] of [[1440, 900], [1280, 640], [1920, 1080]]) {
      const size = `${width}x${height}`;
      await page.setViewportSize({ width, height });
      await page.goto(`/frame/${slug}`);
      await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
      await page.evaluate(() => document.getElementById("guide")!.scrollIntoView({ behavior: "instant" }));
      // Short of the end they are as tall as the window lets them be.
      await expect.poll(async () => (await seen(page)).tall, size).toBeGreaterThanOrEqual(height - 137);

      // By hand: the list is moved to its end, and the last entry there is pressed.
      await page.evaluate(() => {
        const contents = document.querySelector(".guide-contents")!;
        contents.scrollTop = contents.scrollHeight;
        [...contents.querySelectorAll<HTMLElement>(".guide-lists a")].at(-1)!.click();
      });
      await expect.poll(async () => (await seen(page)).marked, size).toBe(true);
      await page.waitForTimeout(800);
      const pressed = await seen(page);
      expect([pressed.off, pressed.inside], `the last entry, ${size}`).toEqual([0, true]);

      await toTheEnd(page);
      await page.waitForTimeout(300);
      const end = await seen(page);
      expect([end.off, end.inside], `the page's end, ${size}`).toEqual([0, true]);
      expect(Math.abs(end.link - pressed.link), `the last entry moved, ${size}`).toBeLessThanOrEqual(1);
    }
  });
}

// Come to from the page's top, where the list stands far below the window, it is at its head: its
// first line is level with the heading of the place gone to.
for (const { slug } of themes) {
  test(`the contents of ${slug} stand at their head when the guide is come to`, async ({ page }) => {
    test.skip(page.viewportSize()!.width < 1024, "a tablet and a phone have a bar at the top");
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [width, height] of [[1536, 695], [1280, 640]]) {
      await page.setViewportSize({ width, height });
      await page.goto(`/frame/${slug}`);
      await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
      await page.evaluate(() => document.querySelector<HTMLElement>('.guide-lists a[href="#guide-colours"]')!.click());
      await expect.poll(async () => (await seen(page)).off).toBe(0);
      const head = await page.evaluate(() => {
        const list = document.querySelector<HTMLElement>(".guide-contents")!;
        return { scrolled: list.scrollTop, first: list.querySelector(".guide-contents-group p")!.getBoundingClientRect().top - list.getBoundingClientRect().top };
      });
      expect(head, `${width}x${height}`).toEqual({ scrolled: 0, first: 0 });
    }
  });
}

// On the narrow ones rooms change the page's height all the way down a long scroll.
test("nothing is measured for the bar of a tablet or a phone", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, "a laptop's contents are cut at the end");
  await page.goto(`/frame/${themes[0].slug}`);
  await expect(page.locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await toTheEnd(page);
  expect(await page.locator(".guide-contents").evaluate((element) => element.style.cssText)).not.toContain("--guide-");
});
