// The way through every theme's guide (docs/ARCHITECTURE.md, The way to a room), inside the theme's
// page, frame by frame: by the dock's button and by every entry of the contents, each way moves the
// page once, what is seen stands where it was or where it is going, the contents do not move and
// name the entry pressed, and the heading comes to rest 40 px below the window's upper edge, or
// below the contents bar, with the entry's divider just past that edge, the last ones too. In
// Chromium at every size; in the other engines at their laptop, tablet, and phone. Safari on iOS
// itself walks the same way in tests/ios.
import { expect, test, type Frame, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { up } from "./gallery-page";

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

/** `bar`: how far the contents stand from where they are held, or nothing where the guide's own
    end pushes them up, as a column at the side is by the last room of a short guide. `band`: how
    high the band is that an entry begins with, its divider and the clear rows. */
type Seen = { at: number; under: number; bar: number; band: number; shown: number; y: number; tall: number; heard?: boolean };

/** In the frame: keeps, frame by frame, where the place and the contents stand and how strongly the
    place is seen, from before a press until the way it starts has been over for half a second, or
    before several presses until the last one's has. A press is heard as a click on a link into the
    guide, or as the dock's word from the page that holds the frame: an engine that draws without a
    graphics card may take seconds to hand it over. Counts the scrolls the page makes. */
function follow({ id, presses }: { id: string; presses: number }) {
  const room = document.getElementById(id)!;
  const bar = document.querySelector(".guide-contents")!;
  // From the entry's own padding, the band and then 40 px: a skipped entry's divider has no size.
  const band = id === "guide" ? 0 : parseFloat(getComputedStyle(room).paddingTop) - 40;
  const kept = window as unknown as { seen: Promise<{ frames: Seen[]; moves: string[] }>; moves: string[]; from: number; heard: number; presses: number; counted?: boolean };
  if (!kept.counted) {
    kept.counted = true;
    const hear = () => ((kept.heard = performance.now()), kept.presses++);
    // While a way melts in, a mouse's click lands on the page as a whole, and way.ts hands it on.
    addEventListener("click", (event) => (event.target as Element).closest?.('a[href^="#guide"]') && hear(), { capture: true });
    addEventListener("message", (event) => event.data?.type === "rupa:guide" && hear());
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
  kept.heard = kept.presses = 0;
  const look = (): Seen => {
    const box = room.getBoundingClientRect(), nav = bar.getBoundingClientRect();
    let shown = 1;
    for (let one: Element | null = room; one; one = one.parentElement) shown *= Number(getComputedStyle(one).opacity);
    const pushed = Math.abs(nav.bottom - document.getElementById("guide")!.getBoundingClientRect().bottom) < 2;
    const off = pushed ? 0 : nav.top - parseFloat(getComputedStyle(bar).top);
    return { at: box.top, under: box.top - nav.bottom, bar: off, band, shown, y: scrollY, tall: document.documentElement.scrollHeight, heard: kept.presses > 0 };
  };
  kept.seen = new Promise((done) => {
    const frames = [look()];
    const from = performance.now();
    let still = from;
    const next = () => {
      const now = performance.now();
      frames.push(look());
      if ("going" in document.documentElement.dataset) still = now;
      // Since the last of the presses waited for.
      const since = kept.presses < presses ? -1 : now - kept.heard;
      if (since < 0 ? now - from < 20_000 : since < 800 || (now - still < 500 && since < 8000)) requestAnimationFrame(next);
      else done({ frames, moves: kept.moves });
    };
    requestAnimationFrame(next);
  });
}
const followed = (frame: Frame) => frame.evaluate(() => (window as unknown as { seen: Promise<{ frames: Seen[]; moves: string[] }> }).seen);

/** In the frame: comes back once the page's place, its length, and the window have stayed as they
    are for a few frames. */
function settle() {
  return new Promise<void>((done) => {
    let last = "", still = 0;
    const from = performance.now();
    const look = () => {
      const now = [scrollY, document.documentElement.scrollHeight, innerHeight].join();
      still = now === last ? still + 1 : 0;
      last = now;
      if (still < 8 && performance.now() - from < 4000) requestAnimationFrame(look);
      else done();
    };
    look();
  });
}

/** How far a place is from where it rests: the lower edge of its band, the divider and two clear
    rows, from the window's upper edge on a laptop, or from the lower edge of the contents bar on
    a tablet and a phone; the guide itself, which has no band, rests at the window's top. */
const rest = (id: string, seen: Seen, narrow: boolean) => (narrow && id !== "guide" ? seen.under : seen.at) + seen.band;

/** Presses, and holds what is seen of the way to its words. One press is one way; `presses` quickly
    after one another are on their way through each other's places. */
async function way(page: Page, frame: Frame, id: string, press: () => Promise<unknown>, { later = false, contents = true, presses = 1 } = {}) {
  const once = presses === 1;
  await frame.evaluate(follow, { id, presses });
  await press();
  const { frames: all, moves } = await followed(frame);
  // Judged from the press: before it, an engine may still be settling the window's new height.
  const frames = all.slice(Math.max(0, all.findIndex((one) => one.heard) - 1));
  const narrow = page.viewportSize()!.width < 1024;
  const [was] = frames, last = frames.at(-1)!;
  // For a failure: how far off, how strongly seen, the page's place and length, each as it changes.
  const told = frames.map((one) => `${Math.round(rest(id, one, narrow))}/${one.shown.toFixed(1)}@${Math.round(one.y)}of${one.tall}`);
  const words = `${id}: ${told.filter((one, turn) => one !== told[turn - 1]).join(" ")} moves ${moves.join("; ")}`;
  expect(Math.abs(rest(id, last, narrow)), `rests elsewhere, ${words}`).toBeLessThanOrEqual(1);
  expect(last.shown, words).toBe(1);
  if (id !== "guide") await arrived(frame, id, narrow);
  if (once) {
    // What can be seen of it stands where it was, or where it goes: never between, nothing settles.
    expect(
      frames.filter((one) => one.shown > 0.01 && Math.abs(one.at - was.at) > 1 && Math.abs(rest(id, one, narrow)) > 1),
      `seen on the way, ${words}`,
    ).toEqual([]);
    expect(moves.length, `the page moved more than once, ${words}`).toBeLessThanOrEqual(1);
  }
  if (contents) expect(frames.filter((one) => Math.abs(one.bar) > 1), `the contents moved, ${id}`).toEqual([]);
  if (later) await stands(frame, id, narrow);
}

/** At an entry: nothing of its divider is below the edge it rests past, its heading stands 40 px
    below that edge, and the contents name it. */
async function arrived(frame: Frame, id: string, narrow: boolean) {
  const seen = await frame.evaluate(
    ({ id, narrow }) => {
      const room = document.getElementById(id)!;
      const edge = narrow ? document.querySelector(".guide-contents")!.getBoundingClientRect().bottom : 0;
      return {
        divider: room.getBoundingClientRect().top + parseFloat(getComputedStyle(room, "::before").height) - edge,
        heading: room.querySelector("h3")!.getBoundingClientRect().top - edge,
        named: document.querySelector('.guide-lists a[aria-current="location"]')?.getAttribute("href"),
      };
    },
    { id, narrow },
  );
  expect(seen.divider, `${id}: its divider is seen`).toBeLessThanOrEqual(-0.4);
  expect(Math.abs(seen.heading - 40), `${id}: its heading, ${seen.heading} px below the edge`).toBeLessThanOrEqual(1);
  expect(seen.named, `the contents name another than ${id}`).toBe(`#${id}`);
}

/** Two seconds on it stands there still. */
async function stands(frame: Frame, id: string, narrow: boolean) {
  await frame.page().waitForTimeout(2000);
  const seen = await frame.evaluate((id) => {
    const room = document.getElementById(id)!;
    const under = room.getBoundingClientRect().top - document.querySelector(".guide-contents")!.getBoundingClientRect().bottom;
    return { at: room.getBoundingClientRect().top, under, band: id === "guide" ? 0 : parseFloat(getComputedStyle(room).paddingTop) - 40 };
  }, id);
  expect(Math.abs(rest(id, { ...seen, bar: 0, shown: 1, y: 0, tall: 0 }, narrow)), `${id}, two seconds on`).toBeLessThanOrEqual(1);
  if (id !== "guide") await arrived(frame, id, narrow);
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
  await expect(page.frameLocator(".carrier iframe").locator("html[data-ready]")).toBeAttached({ timeout: 60_000 });
  await up(page);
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
  const bar = async () => {
    await page.setViewportSize({ width, height: height - BARS[turns++ % BARS.length] });
    await frame.evaluate(settle);
  };

  // A guide learns the true heights of its rooms once the page rests after starting
  // (guide/heights.ts): a press before that would be the one to learn them.
  await frame.waitForFunction(() => {
    const learnt = (element: Element): boolean =>
      [...(element.children as HTMLCollectionOf<HTMLElement>)].every((one) =>
        getComputedStyle(one).contentVisibility === "auto" ? one.getBoundingClientRect().bottom <= 0 || !!one.style.getPropertyValue("contain-intrinsic-block-size") : learnt(one),
      );
    return learnt(document.body);
  });
  await way(page, frame, "guide", dock, { later: true, contents: false });

  const groups = await frame.evaluate(() =>
    [...document.querySelectorAll(".guide-contents-group")].map((group) => [...group.querySelectorAll("a")].map((link) => (link as HTMLAnchorElement).hash.slice(1))),
  );
  expect(groups.flat().length).toBeGreaterThan(30);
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
  }, { later: true, presses: quick.length });

  // And from the middle of what stands before the guide.
  await frame.evaluate(() => scrollTo({ top: (scrollY + document.getElementById("guide")!.getBoundingClientRect().top) / 2, behavior: "instant" }));
  await way(page, frame, "guide", dock, { later: true, contents: false });
}

test.describe("at this engine's own size", () => {
  // Chromium walks every size below, in one project.
  test.skip(({ browserName }) => browserName === "chromium");
  for (const { slug, name } of themes) {
    test(`walks the guide of ${name}`, async ({ page, hasTouch }) => {
      test.setTimeout(600_000);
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
        test.setTimeout(600_000);
        await walk(page, slug, size.touch);
      });
    }
  });
}
