// The line above a guide's heading: whichever entry of whichever guide is pressed, the page comes
// to rest with the section's dividing line in sight, as far down as for every other: at the top of
// the window on a laptop, and one small space under the contents' bar on a tablet and a phone.
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { ready } from "./frame-page";

const SIZES = [
  { width: 1536, height: 695, touch: false, below: 0 },
  { width: 820, height: 1180, touch: true, below: 8 },
  { width: 428, height: 926, touch: true, below: 8 },
];

/** Where the room stands against the contents' bar (or the window's top), and whether it has a line to show. */
const stands = (page: Page, id: string, bar: boolean) =>
  page.evaluate(
    ([id, bar]) => {
      const room = document.getElementById(id as string)!;
      const under = bar ? document.querySelector(".guide-contents")!.getBoundingClientRect().bottom : 0;
      const look = getComputedStyle(room);
      return {
        at: room.getBoundingClientRect().top - under,
        line: parseFloat(look.borderTopWidth) > 0 || look.backgroundImage !== "none",
        // Where the page ends, its last rooms cannot come up to the top.
        ended: scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
      };
    },
    [id, bar] as const,
  );

for (const size of SIZES) {
  test.describe(`at ${size.width}x${size.height}`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch, isMobile: size.touch });

    for (const { slug } of themes) {
      test(`${slug}: every entry of the guide shows its line`, async ({ page }, info) => {
        test.skip(info.project.name !== "laptop", "the sizes are set here");
        test.setTimeout(120_000);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/frame/${slug}`);
        await ready(page);
        const entries = await page.locator(".guide-lists a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).hash.slice(1)));
        expect(entries.length).toBeGreaterThan(10);

        for (const id of entries) {
          await page.evaluate((id) => (document.querySelector(`.guide-lists a[href="#${id}"]`) as HTMLElement).click(), id);
          await expect(async () => {
            const seen = await stands(page, id, size.touch);
            expect(seen.line, `${id} has no line`).toBe(true);
            if (seen.ended) expect(seen.at, `${id}, at the page's end`).toBeGreaterThanOrEqual(size.below - 1);
            else expect(Math.abs(seen.at - size.below), `${id} rests ${seen.at} under the top, not ${size.below}`).toBeLessThanOrEqual(1);
          }).toPass({ timeout: 8_000 });
        }
      });
    }
  });
}
