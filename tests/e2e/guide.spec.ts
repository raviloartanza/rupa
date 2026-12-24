// The skeleton of a guide as the browser shows it, on every theme's page, the fixture first
// (docs/PRD.md, The theme).
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { ready } from "./frame-page";

for (const { slug, name } of [fixture, ...themes]) {
  test.describe(`${name}, its guide`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/frame/${slug}`);
      await ready(page);
    });

    const contents = (page: Page) => page.getByRole("navigation", { name: "Contents of the guide" });
    const offset = (page: Page, id: string) =>
      page.locator(`#${id}`).evaluate((room) => room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop));

    test("goes where its contents say, by the keyboard, and marks the place", async ({ page }) => {
      // On a narrow screen the entries are those of one group: its name brings them up.
      if (page.viewportSize()!.width < 1024) await contents(page).getByRole("link", { name: "Content", exact: true }).click();
      const link = contents(page).getByRole("link", { name: "Tooltip" });
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#guide-tooltip h3")).toBeInViewport();
      await expect(link).toHaveAttribute("aria-current", "location");
      await expect(link).toBeInViewport();
    });

    // Rooms out of sight are only estimated in height, and are drawn on the way past: a jump
    // must come to rest at its room, not where the room was when the jump set off.
    test("comes to a room from the page's end", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      /** The place the page comes to rest at: unmoved for a whole second. */
      const rest = () =>
        page.evaluate(
          () =>
            new Promise<number>((done) => {
              let last = -1, still = 0;
              const look = setInterval(() => {
                still = scrollY === last ? still + 1 : 0;
                last = scrollY;
                if (still === 10) done((clearInterval(look), last));
              }, 100);
            }),
        );
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      const end = await rest();
      // Out of sight on a narrow screen, where another group's entries are shown.
      await contents(page).getByRole("link", { name: "Typography", includeHidden: true }).evaluate((link: HTMLAnchorElement) => link.click());
      await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(end);
      await rest();
      expect(Math.abs(await offset(page, "guide-typography"))).toBeLessThan(4);
    });

    test("keeps its contents in two rows on a narrow screen, the groups above their entries", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 1024, "one list at the side");
      const group = contents(page).getByRole("link", { name: "Content", exact: true });
      await group.click();
      await expect(page.locator("#guide-card h3")).toBeInViewport();
      const entry = contents(page).getByRole("link", { name: "Card", exact: true });
      await expect(entry).toBeVisible();
      await expect(group).toHaveAttribute("aria-current", "true");
      await expect(contents(page).getByRole("link", { name: "Button", exact: true })).toBeHidden();
      const above = (await group.boundingBox())!, below = (await entry.boundingBox())!;
      expect(above.y + above.height).toBeLessThanOrEqual(below.y + 1);
      for (const { height } of [above, below]) expect(height).toBeGreaterThanOrEqual(44);
    });

    // What the page does on its way is looked at every frame: a slow machine sees fewer places
    // on the way, never none.
    test("takes a moment on the way to a room, and lands on it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const places = await page.evaluate(
        () =>
          new Promise<number[]>((done) => {
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
            const seen: number[] = [];
            let still = 0;
            const look = () => {
              still = seen.at(-1) === scrollY ? still + 1 : 0;
              seen.push(scrollY);
              if (still < 20 || seen.length < 30) requestAnimationFrame(look);
              else done(seen);
            };
            requestAnimationFrame(look);
          }),
      );
      const end = places.at(-1)!;
      expect(places.filter((y) => y > 0 && y < end - 200).length).toBeGreaterThan(2);
      expect(Math.abs(await offset(page, "guide-tooltip"))).toBeLessThan(4);
      await expect(page).toHaveURL(/#guide-tooltip$/);
      await expect(page.locator("#guide-tooltip")).toBeFocused();
    });

    // Rooms out of sight are skipped, and a fast way could outrun the browser's drawing of them.
    test("draws every room the way passes, in the frame that passes it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const bare = await page.evaluate(
        () =>
          new Promise<string[]>((done) => {
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-empty"]')!.click();
            const found = new Set<string>();
            let last = -1, still = 0, frames = 0;
            // Asked for after the way's own frame, so each look comes after its step.
            const look = () => {
              for (const room of document.querySelectorAll("#guide .room, #guide .found")) {
                const box = room.getBoundingClientRect();
                if (box.bottom > 0 && box.top < innerHeight && !room.firstElementChild!.checkVisibility({ contentVisibilityAuto: true })) found.add(room.id);
              }
              still = last === scrollY ? still + 1 : 0;
              last = scrollY;
              if (still < 20 || ++frames < 30) requestAnimationFrame(look);
              else done([...found]);
            };
            requestAnimationFrame(look);
          }),
      );
      expect(bare).toEqual([]);
      // The last room may sit lower than the top: it lands there, or where the page ends.
      const short = async () => Math.min(await offset(page, "guide-empty"), await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY));
      await expect.poll(async () => Math.abs(await short())).toBeLessThan(4);
    });

    test("gives the page back when the visitor takes it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const places = await page.evaluate(
        () =>
          new Promise<number[]>((done) => {
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
            const seen: number[] = [];
            const look = () => {
              seen.push(scrollY);
              // The visitor's own wheel, four frames in.
              if (seen.length === 4) dispatchEvent(new WheelEvent("wheel"));
              if (seen.length < 40) requestAnimationFrame(look);
              else done(seen);
            };
            requestAnimationFrame(look);
          }),
      );
      expect(await offset(page, "guide-tooltip")).toBeGreaterThan(500);
      expect(Math.abs(places.at(-1)! - places[5])).toBeLessThan(100);
    });

    test("goes at once where less movement is asked for", async ({ page }) => {
      const moved = await page.evaluate(() => {
        document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
        return scrollY;
      });
      expect(moved).toBeGreaterThan(1000);
      await expect.poll(async () => Math.abs(await offset(page, "guide-tooltip"))).toBeLessThan(4);
    });

    test("carries the mark of the place to where it goes", async ({ page }) => {
      test.skip(page.viewportSize()!.width < 1024, "rows that slide on a narrow screen");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const tops = await page.evaluate(
        () =>
          new Promise<number[]>((done) => {
            const lists = document.querySelector(".guide-lists")!, mark = lists.querySelector(":scope > .guide-mark")!;
            const seen: number[] = [];
            const began = performance.now();
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-icons"]')!.click();
            const look = () => {
              seen.push(mark.getBoundingClientRect().top - lists.getBoundingClientRect().top);
              if (performance.now() - began < 1500) requestAnimationFrame(look);
              else done(seen);
            };
            requestAnimationFrame(look);
          }),
      );
      const [from, to] = [tops[0], tops.at(-1)!];
      expect(to - from).toBeGreaterThan(100);
      expect(tops.some((top) => top > from + 10 && top < to - 10)).toBe(true);
    });

    test("opens at the room its address names", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto("about:blank");
      await page.goto(`/frame/${slug}#guide-tooltip`);
      await ready(page);
      await page.waitForTimeout(3000); // any scroll the load set off has ended
      const off = await page.locator("#guide-tooltip").evaluate((room) => room.getBoundingClientRect().top - parseFloat(getComputedStyle(room).scrollMarginTop));
      expect(Math.abs(off)).toBeLessThan(4);
    });

    test("plays a motion again on the large example", async ({ page }) => {
      const room = page.locator("#guide-button");
      const moved = room.locator(".room-stage [data-state]");
      await room.getByRole("button", { name: "Play again" }).click();
      await expect(moved.first()).toBeAttached();
      await expect(moved).toHaveCount(0);
    });

    test("shows the figures of the look in force", async ({ page }) => {
      await page.locator("html").evaluate((root) => root.style.setProperty("--space-md", "21px"));
      await expect(page.locator('#guide-spacing [data-token="space-md"]')).toHaveText("21px");
    });

    test("never scrolls sideways", async ({ page }) => {
      // Against the screen, not the window: a phone's window grows to take whatever sticks out.
      expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, window.innerWidth))).toBeLessThanOrEqual(page.viewportSize()!.width);
    });
  });
}
