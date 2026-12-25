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

    // Two rows of words in one place cannot be read: one is nearly out before the other shows.
    test("never stands one group's entries over another's", async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 1024, "one list at the side");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const both = await contents(page).evaluate((nav) => {
        const groups = [...nav.querySelectorAll<HTMLElement>(".guide-contents-group")];
        const from = groups.find((group) => group.hasAttribute("data-current"))!, to = groups.find((group) => group !== from)!;
        const seen = () => Math.min(Number(getComputedStyle(from).opacity), Number(getComputedStyle(to).opacity));
        from.removeAttribute("data-current");
        to.setAttribute("data-current", "");
        seen();
        // Held and read moment by moment, on the movement's own clock.
        const running = [from, to].flatMap((group) => group.getAnimations());
        running.forEach((one) => one.pause());
        let most = 0;
        for (let at = 0; at <= 1000; at += 20) {
          running.forEach((one) => (one.currentTime = at));
          most = Math.max(most, seen());
        }
        return { most, moved: running.length, ends: Number(getComputedStyle(to).opacity) };
      });
      expect(both.moved).toBeGreaterThan(0);
      expect(both.most).toBeLessThan(0.25);
      expect(both.ends).toBe(1);
    });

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

    /** The animations of a way's picture that are running: the old place leaving, the new one coming. */
    const onTheWay = () => document.getAnimations().filter((flight) => (flight.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition")).length;

    // The page does not travel through the rooms, where it trembled: it is there at once, under the
    // picture it had, and that picture takes its time. The room's own place is looked at every
    // frame: that is what is seen, whatever a browser does with its count of the scroll.
    test("moves once on the way to a room, and takes a moment over it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const seen = await page.evaluate(
        () =>
          new Promise<{ places: number[]; took: number }>((done) => {
            const room = () => Math.round(document.getElementById("guide-tooltip")!.getBoundingClientRect().top / 8);
            const clicked = performance.now();
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
            const places = [room()];
            let still = 0, took = 0;
            const look = () => {
              const going = document.documentElement.hasAttribute("data-going"), place = room();
              // Counted from the press to the end: a slow machine can only make it longer.
              if (!going) took ||= performance.now() - clicked;
              still = !going && places.at(-1) === place ? still + 1 : 0;
              if (places.at(-1) !== place) places.push(place);
              if (still < 30) requestAnimationFrame(look);
              else done({ places, took });
            };
            requestAnimationFrame(look);
          }),
      );
      // One step, from where it was to where it goes: nothing between, and nothing after.
      expect(seen.places).toHaveLength(2);
      expect(seen.took).toBeGreaterThan(590);
      expect(Math.abs(await offset(page, "guide-tooltip"))).toBeLessThan(4);
      await expect(page).toHaveURL(/#guide-tooltip$/);
      await expect(page.locator("#guide-tooltip")).toBeFocused();
    });

    // Rooms out of sight are skipped: what the way shows has to be drawn in that same frame.
    test("shows no bare room on the way", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const bare = await page.evaluate(
        () =>
          new Promise<string[]>((done) => {
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-empty"]')!.click();
            const found = new Set<string>();
            let last = -1, still = 0, frames = 0;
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

    // Old and new give way without a dark moment: the old place stays still and whole under the
    // new one, which comes over it from a step too short to read as a scroll, and the two are
    // read through each other no longer than a glance.
    test("holds the old place whole until the new one is over it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.evaluate(() => document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click());
      await page.waitForFunction(onTheWay);
      const seen = await page.evaluate(() => {
        const flights = document.getAnimations().filter((flight) => (flight.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"));
        flights.forEach((flight) => flight.pause());
        const long = Math.max(...flights.map((flight) => Number(flight.effect!.getComputedTiming().endTime)));
        const of = (picture: string) => getComputedStyle(document.documentElement, `::view-transition-${picture}(root)`);
        /** How far a picture stands from its place: the second figure of its translate. */
        const off = (picture: string) => Math.abs(parseFloat(of(picture).translate.split(" ")[1] ?? "0"));
        const steps: { old: number; fresh: number; moved: number; step: number }[] = [];
        for (let at = 0; at <= long; at += 10) {
          flights.forEach((flight) => (flight.currentTime = at));
          steps.push({ old: Number(of("old").opacity), fresh: Number(of("new").opacity), moved: off("old"), step: off("new") });
        }
        flights.forEach((flight) => flight.finish());
        return { long, steps };
      });
      expect(Math.min(...seen.steps.map((step) => step.old))).toBe(1);
      expect(Math.max(...seen.steps.map((step) => step.moved))).toBe(0);
      expect(Math.max(...seen.steps.map((step) => step.step))).toBeLessThanOrEqual(16);
      expect(seen.steps.at(-1)!.fresh).toBe(1);
      expect(seen.steps.filter((step) => step.fresh > 0.2 && step.fresh < 0.8).length * 10).toBeLessThanOrEqual(150);
      // Soft, not hurried: longer than a glance from end to end.
      expect(seen.long).toBeGreaterThanOrEqual(900);
    });

    // A browser with no view transitions has no old picture to hold: the place is there at
    // once and comes to rest from a short step away, in full.
    test("never goes dark where there is no view transition", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const seen = await page.evaluate(
        () =>
          new Promise<{ faintest: number; moved: boolean }>((done) => {
            Object.defineProperty(document, "startViewTransition", { value: undefined, configurable: true });
            const room = document.getElementById("guide-tooltip")!;
            document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click();
            let faintest = 1, frames = 0;
            const tops = new Set<number>();
            const look = () => {
              let strength = 1;
              for (let element: Element | null = room; element; element = element.parentElement) strength *= Number(getComputedStyle(element).opacity);
              faintest = Math.min(faintest, strength);
              tops.add(Math.round(room.getBoundingClientRect().top));
              if (++frames < 90) requestAnimationFrame(look);
              else done({ faintest, moved: tops.size > 2 });
            };
            look();
          }),
      );
      expect(seen).toEqual({ faintest: 1, moved: true });
      await expect.poll(async () => Math.abs(await offset(page, "guide-tooltip"))).toBeLessThan(4);
    });

    test("gives the page back when the visitor takes it", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.evaluate(() => document.querySelector<HTMLElement>('.guide-contents a[href="#guide-tooltip"]')!.click());
      await page.waitForFunction(onTheWay);
      // The visitor's own wheel, in the middle of it.
      const left = await page.evaluate(async () => {
        dispatchEvent(new WheelEvent("wheel"));
        for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
        return document.documentElement.hasAttribute("data-going");
      });
      expect(left).toBe(false);
      expect(await page.evaluate(onTheWay)).toBe(0);
      expect(Math.abs(await offset(page, "guide-tooltip"))).toBeLessThan(4);
    });

    test("obeys a press in the middle of a way", async ({ page }) => {
      // On a narrow screen the entries are those of one group: its name brings them up.
      if (page.viewportSize()!.width < 1024) await contents(page).getByRole("link", { name: "Content", exact: true }).click();
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const next = contents(page).getByRole("link", { name: "Avatar", exact: true });
      await contents(page).getByRole("link", { name: "Tooltip", exact: true }).click();
      await page.waitForFunction(onTheWay);
      // The row of entries slides to its marked one: press where the link comes to stand.
      const { x, y } = await next.evaluate(async (link) => {
        let was = 0, still = 0, box = link.getBoundingClientRect();
        for (let frame = 0; frame < 60 && still < 5; frame++) {
          await new Promise(requestAnimationFrame);
          box = link.getBoundingClientRect();
          still = Math.abs(box.x - was) < 0.5 ? still + 1 : 0;
          was = box.x;
        }
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      });
      if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await expect(page).toHaveURL(/#guide-avatar$/);
      await expect.poll(async () => Math.abs(await offset(page, "guide-avatar"))).toBeLessThan(4);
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
