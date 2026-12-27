// The way through every theme's guide (docs/ARCHITECTURE.md, The way to a room), inside the theme's
// page, frame by frame: by the dock's button and by every entry of the contents, each way moves the
// page once, what is seen stands where it was or where it is going, the heading comes to rest right
// under the contents with its dividing line in sight, the last ones too, and the contents do not
// move. In Chromium at every size; in the other engines at their laptop, tablet, and phone. Safari
// on iOS itself walks the same way in tests/ios.
import { expect, test, type Frame, type Page } from "@playwright/test";
import { themes } from "../../src/themes";

/** From one laptop to the smallest phone, upright and lying (PRD, NFR-07). */
const SIZES = [
  { width: 1536, height: 695, touch: false },
  { width: 820, height: 1180, touch: true },
  { width: 428, height: 926, touch: true },
  { width: 390, height: 844, touch: true },
  { width: 360, height: 640, touch: true },
  { width: 844, height: 390, touch: true },
  { width: 320, height: 568, touch: true },
];
/** As much as a browser's bar takes from the window when it comes, and gives when it goes. */
const BARS = [0, 90, 0, 60, 110];

type Seen = { at: number; under: number; bar: number; shown: number; y: number; tall: number };

/** In the frame: keeps, frame by frame, where the place and the contents stand and how strongly the
    place is seen, until a way has been over for half a second. Counts the scrolls the page makes. */
function follow(id: string) {
  const room = document.getElementById(id)!;
  const bar = document.querySelector(".guide-contents")!;
  const kept = window as unknown as { seen: Promise<{ frames: Seen[]; moves: string[] }>; moves: string[]; from: number; counted?: boolean };
  if (!kept.counted) {
    kept.counted = true;
    for (const name of ["scrollTo", "scrollBy"] as const) {
      const own = window[name].bind(window) as (...all: unknown[]) => void;
      Object.assign(window, {
        [name]: (...all: unknown[]) => {
          const before = scrollY, tall = document.documentElement.scrollHeight;
          own(...all);
          kept.moves.push(`${Math.round(performance.now() - kept.from)} ms: ${Math.round(before)} to ${Math.round(scrollY)} of ${tall}`);
        },
      });
    }
  }
  kept.moves = [];
  kept.from = performance.now();
  const look = (): Seen => {
    const box = room.getBoundingClientRect(), nav = bar.getBoundingClientRect();
    let shown = 1;
    for (let one: Element | null = room; one; one = one.parentElement) shown *= Number(getComputedStyle(one).opacity);
    return { at: box.top, under: box.top - nav.bottom, bar: nav.top, shown, y: scrollY, tall: document.documentElement.scrollHeight };
  };
  kept.seen = new Promise((done) => {
    const frames = [look()];
    const from = performance.now();
    let still = from;
    const next = () => {
      const now = performance.now();
      frames.push(look());
      if ("going" in document.documentElement.dataset) still = now;
      if (now - from < 800 || (now - still < 500 && now - from < 8000)) requestAnimationFrame(next);
      else done({ frames, moves: kept.moves });
    };
    requestAnimationFrame(next);
  });
}
const followed = (frame: Frame) => frame.evaluate(() => (window as unknown as { seen: Promise<{ frames: Seen[]; moves: string[] }> }).seen);

/** How far a place is from where it rests: at the window's top on a laptop, and so is the guide
    itself, whose head holds the contents; a room on a tablet and a phone one small space under them. */
const rest = (id: string, seen: Seen, narrow: boolean) => (narrow && id !== "guide" ? seen.under - 8 : seen.at);

/** Presses, and holds what is seen of the way to its words. `once`: one press, one way: several
    quickly after one another are on their way through each other's places. */
async function way(page: Page, frame: Frame, id: string, press: () => Promise<unknown>, { later = false, contents = true, once = true } = {}) {
  await frame.evaluate(follow, id);
  await press();
  const { frames, moves } = await followed(frame);
  const narrow = page.viewportSize()!.width < 1024;
  const [was] = frames, last = frames.at(-1)!;
  // For a failure: how far off, how strongly seen, the page's place and length, each as it changes.
  const told = frames.map((one) => `${Math.round(rest(id, one, narrow))}/${one.shown.toFixed(1)}@${Math.round(one.y)}of${one.tall}`);
  const words = `${id}: ${told.filter((one, turn) => one !== told[turn - 1]).join(" ")} moves ${moves.join("; ")}`;
  expect(Math.abs(rest(id, last, narrow)), `rests elsewhere, ${words}`).toBeLessThanOrEqual(1);
  expect(last.shown, words).toBe(1);
  if (once) {
    // What can be seen of it stands where it was, or where it goes: never between, nothing settles.
    expect(
      frames.filter((one) => one.shown > 0.01 && Math.abs(one.at - was.at) > 1 && Math.abs(rest(id, one, narrow)) > 1),
      `seen on the way, ${words}`,
    ).toEqual([]);
    expect(moves.length, `the page moved more than once, ${words}`).toBeLessThanOrEqual(1);
  }
  if (contents) expect(frames.filter((one) => Math.abs(one.bar - was.bar) > 1), `the contents moved, ${id}`).toEqual([]);
  if (later) await stands(frame, id, narrow);
}

/** Two seconds on it stands there still, with its dividing line. */
async function stands(frame: Frame, id: string, narrow: boolean) {
  await frame.page().waitForTimeout(2000);
  const seen = await frame.evaluate((id) => {
    const room = document.getElementById(id)!;
    return { at: room.getBoundingClientRect().top, under: room.getBoundingClientRect().top - document.querySelector(".guide-contents")!.getBoundingClientRect().bottom };
  }, id);
  expect(Math.abs(rest(id, { ...seen, bar: 0, shown: 1, y: 0, tall: 0 }, narrow)), `${id}, two seconds on`).toBeLessThanOrEqual(1);
}

/** In the frame: slides the contents' row, or their list at the side, until the entry is in sight. */
function reach(css: string) {
  const link = document.querySelector<HTMLElement>(css)!;
  for (let box = link.parentElement!; !box.matches(".guide"); box = box.parentElement!) {
    const seen = box.getBoundingClientRect(), at = link.getBoundingClientRect();
    if (at.left < seen.left || at.right > seen.right) box.scrollLeft += at.left - seen.left - (seen.width - at.width) / 2;
    if (at.top < seen.top || at.bottom > seen.bottom) box.scrollTop += at.top - seen.top - (seen.height - at.height) / 2;
  }
  // What a press there would find. While a way melts in, it finds the page as a whole, which way.ts hands on.
  if ("going" in document.documentElement.dataset) return "";
  const at = link.getBoundingClientRect();
  const found = document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2);
  return found === link ? "" : `${found?.tagName}.${found?.className} over it at ${Math.round(at.x)},${Math.round(at.y)}, contents away: ${link.closest(".guide-contents")!.hasAttribute("data-away")}`;
}

async function walk(page: Page, slug: string, hasTouch: boolean) {
  await page.goto(`/themes/${slug}`);
  await expect(page.frameLocator(".theme-page iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await expect(page.getByTestId("cover")).toBeHidden();
  const frame = page.frames().find((frame) => frame.url().includes("/frame/"))!;
  /** An entry is brought into sight in its own row, as a finger's swipe does, and pressed where it
      stands: asked to bring it in itself, the test's browser would scroll the page as well. */
  const press = (css: string) => async () => {
    expect(await frame.evaluate(reach, css), css).toBe("");
    const box = (await frame.locator(css).boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  };
  const dock = () => (hasTouch ? page.getByRole("button", { name: "Components" }).tap() : page.getByRole("button", { name: "Components" }).click());
  const entry = (id: string) => `.guide-lists a[href="#${id}"]`;
  const { width, height } = page.viewportSize()!;
  let turns = 0;
  /** The browser's bar comes or goes before a press. */
  const bar = () => page.setViewportSize({ width, height: height - BARS[turns++ % BARS.length] });

  await way(page, frame, "guide", dock, { later: true, contents: false });

  const groups = await frame.evaluate(() =>
    [...document.querySelectorAll(".guide-contents-group")].map((group) => [...group.querySelectorAll("a")].map((link) => (link as HTMLAnchorElement).hash.slice(1))),
  );
  expect(groups.flat().length).toBeGreaterThan(30);
  const lined = await frame.evaluate((ids) => ids.filter((id) => {
    const look = getComputedStyle(document.getElementById(id)!);
    return !(parseFloat(look.borderTopWidth) > 0 || look.backgroundImage !== "none");
  }), groups.flat());
  expect(lined, "rooms with no line").toEqual([]);

  for (const entries of groups) {
    // A tablet and a phone show one group's entries: its name brings them.
    if (width < 1024) {
      await bar();
      await way(page, frame, entries[0], press(`.guide-names a[href="#${entries[0]}"]`));
    }
    for (const id of entries) {
      if (width < 1024 && id === entries[0]) continue;
      await bar();
      await way(page, frame, id, press(entry(id)), { later: id === entries.at(-1) });
    }
  }

  // Quickly after one another: the last one is where it ends.
  const quick = groups.at(-1)!.slice(0, 3);
  await way(page, frame, quick[2], async () => {
    for (const id of quick) await press(entry(id))();
  }, { later: true, once: false });

  // And from the middle of what stands before the guide.
  await frame.evaluate(() => scrollTo({ top: (scrollY + document.getElementById("guide")!.getBoundingClientRect().top) / 2, behavior: "instant" }));
  await way(page, frame, "guide", dock, { later: true, contents: false });
}

test.describe("at this engine's own size", () => {
  // Chromium walks every size below, in one project.
  test.skip(({ browserName }) => browserName === "chromium");
  for (const { slug, name } of themes) {
    test(`walks the guide of ${name}`, async ({ page, hasTouch }) => {
      test.setTimeout(300_000);
      await walk(page, slug, hasTouch);
    });
  }
});

for (const size of SIZES) {
  test.describe(`at ${size.width}x${size.height}`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: size.touch, isMobile: size.touch });
    test.skip(({ browserName }) => browserName !== "chromium");
    for (const { slug, name } of themes) {
      test(`walks the guide of ${name}`, async ({ page }, info) => {
        test.skip(info.project.name !== "laptop", "the sizes are set here");
        test.setTimeout(300_000);
        await walk(page, slug, size.touch);
      });
    }
  });
}
