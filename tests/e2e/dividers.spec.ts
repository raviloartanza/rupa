// The two dividers of every guide (docs/PRD.md, The theme; DESIGN.md, Theme page): a thick band
// that every entry begins with, and a thin line across the head of each row and group after an
// entry's first. Where they stand is the skeleton's; each theme paints its own, and one that
// lacks either fails here. Nothing else parts anything in a guide. After a press in the contents
// the band lies just past the window's upper edge, or behind the contents bar, and not one row of
// its pixels is seen. Where every entry comes to rest is held by guide-walk.spec.ts.
import { expect, test, type Page } from "@playwright/test";
import { themes } from "../../src/themes";
import { theme as fixture } from "../fixtures/theme/theme";
import { ready } from "./frame-page";

async function open(page: Page, slug: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/frame/${slug}/docs`);
  await ready(page);
}

/** In the page: what the guide parts its entries, rows, and groups with, and every other line. */
function read() {
  const guide = document.getElementById("guide")!;
  const clear = (colour: string) => colour === "transparent" || /(?:, |\/ )0\)$/.test(colour);
  const name = (one: Element) => `${one.closest(".found, .room")?.id ?? ""} ${one.tagName.toLowerCase()}.${one.getAttribute("class") ?? ""}`.trim();
  /** The divider an element lays before itself: how tall, and whether there is anything to see. */
  const divider = (one: Element) => {
    const style = getComputedStyle(one, "::before");
    const painted = style.backgroundImage !== "none" || !clear(style.backgroundColor);
    return { height: style.content === "none" ? 0 : parseFloat(style.height), width: parseFloat(style.width), top: parseFloat(style.top), painted };
  };
  const entries = [...guide.querySelectorAll<HTMLElement>(".found, .room")];
  const thick = entries.map((entry) => ({
    id: entry.id,
    ...divider(entry),
    across: entry.getBoundingClientRect().width,
    heading: entry.querySelector("h3")!.getBoundingClientRect().top - entry.getBoundingClientRect().top,
  }));

  /** The rows and groups that must lay a thin one: every row after the first of Typography (its
      two faces count as the first), Spacing, and Motion, and each group of Colours that begins a
      row of them after the first. */
  const groups = [...guide.querySelectorAll<HTMLElement>(".colour-group")];
  const begins = groups.filter((group, at) => at > 0 && group.offsetTop > groups[at - 1].offsetTop);
  const rows = [
    ...guide.querySelectorAll<HTMLElement>(".levels-of-type li, .spaces li + li, .rails li + li, .movement > .curves"),
    ...begins,
  ];
  const thin = rows.map((row) => {
    const line = divider(row);
    const list = row.closest(".levels-of-type, .spaces, .movement, .colour-groups")!;
    const at = row.getBoundingClientRect().top + line.top;
    /** What stands before it in the list: the line comes after all of it, and before the row's own. */
    const before = [...list.querySelectorAll<HTMLElement>(".colour-group, li, .rails")].filter(
      (other) => other !== row && !other.contains(row) && !row.contains(other) && other.getBoundingClientRect().top < row.getBoundingClientRect().top - 1,
    );
    return {
      row: name(row),
      ...line,
      across: list.getBoundingClientRect().width,
      follows: before.every((other) => other.getBoundingClientRect().bottom <= at + 0.5),
      leads: [...row.children].every((child) => child.getBoundingClientRect().top >= at + line.height - 0.5),
    };
  });
  const colourRows = 1 + begins.length;
  const columns = groups.length - begins.length;
  const parted = new Set<Element>([...entries, ...rows]);

  // Anything else that draws a line: a rule on one side or two facing ones, a sliver of a box, or
  // a background a few pixels high. What a component or a specimen draws is its own.
  const own = ".room-stage > *, .room-pose, .swatch-disc, .space-bar, .corner-shape, .shadow-bench, .bead, .curves svg, .icons svg, .face-glyphs, .room-replay";
  const lines: string[] = [];
  for (const one of [guide.querySelector(".guide-head")!, ...guide.querySelectorAll(".guide-head *, .guide-body *")]) {
    if (one.closest(own)) continue;
    for (const pseudo of ["", "::before", "::after"]) {
      if (pseudo === "::before" && parted.has(one)) continue;
      const style = getComputedStyle(one, pseudo);
      if (pseudo && style.content === "none") continue;
      const sides = (["Top", "Right", "Bottom", "Left"] as const).map(
        (side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none" && !clear(style[`border${side}Color`]),
      );
      // A line has length: a small drawing made of borders, as a sail is, parts nothing.
      if (pseudo && !(parseFloat(style.width) >= 40)) continue;
      const painted = style.backgroundImage !== "none" || !clear(style.backgroundColor);
      const sliver = !!pseudo && parseFloat(style.height) <= 4 && painted;
      const stripe = style.backgroundImage !== "none" && style.backgroundSize.split(", ").some((size) => /^100% [1-4]px$/.test(size));
      const inset = /0px -?[1-9]px 0px 0px inset/.test(style.boxShadow);
      // A box with all four sides is a thing, not a line between two. A bead's way is drawn as its
      // theme likes, save as a rule under or over it: beside the line between two rows that reads
      // as a second one.
      const ruled = sides.some(Boolean) && !sides.every(Boolean);
      if (ruled || (!one.matches(".rail") && (sliver || stripe || inset))) lines.push(`${name(one)}${pseudo}`);
    }
  }
  return { thick, thin, lines, colourRows, columns };
}

for (const { slug, name } of [fixture, ...themes]) {
  test(`parts the guide of ${name} with a thick divider between entries and a thin one within them`, async ({ page }) => {
    await open(page, slug);
    await page.addStyleTag({ content: ".found, .room { content-visibility: visible !important }" });
    // The groups of the colours say which begins a row once the window has told them.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const { thick, thin, lines, colourRows, columns } = await page.evaluate(read);

    const tall = thick[0].height;
    for (const { id, height, width, top, painted, across, heading } of thick) {
      expect({ id, height, top, painted }, `the band of ${id}`).toEqual({ id, height: tall, top: 0, painted: true });
      expect(Math.abs(width - across), `the band of ${id} is as wide as its entry`).toBeLessThanOrEqual(1);
      // The band is the divider and two clear rows; 40 px on, the heading.
      expect(Math.abs(heading - height - 2 - 40), `${id}: 40 px from the band to its heading`).toBeLessThanOrEqual(0.5);
    }

    expect(thin.length).toBeGreaterThan(10);
    const fine = thin[0].height;
    for (const line of thin) {
      expect({ row: line.row, height: line.height, painted: line.painted, follows: line.follows, leads: line.leads }).toEqual({ row: line.row, height: fine, painted: true, follows: true, leads: true });
      expect(Math.abs(line.width - line.across), `the line over ${line.row} is as wide as its list`).toBeLessThanOrEqual(1);
    }
    // Told apart at a glance.
    expect(fine).toBeGreaterThanOrEqual(1);
    expect(tall).toBeGreaterThanOrEqual(fine * 4);

    // On a phone every group of colours stands alone; wider, they stand in rows.
    if (page.viewportSize()!.width < 768) expect(columns).toBe(1);
    else expect(columns).toBeGreaterThan(1);
    expect(colourRows).toBeGreaterThan(1);
    expect(await page.locator(".colour-group[data-parted]").count()).toBe(colourRows - 1);

    expect(lines, "no other line parts anything").toEqual([]);
  });
}

// Forced colours drop a painted background: a divider drawn as one must be drawn all the same.
for (const { slug, name } of [fixture, ...themes]) {
  test(`keeps both dividers of ${name} under forced colours`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await open(page, slug);
    // Nothing skipped, above the guide either: a height learnt late would move the line off the window.
    await page.addStyleTag({ content: "* { content-visibility: visible !important }" });
    for (const line of ["#guide-typography", "#guide-typography [data-parted]"]) {
      const divider = page.locator(line).first();
      await divider.evaluate((one) => scrollBy({ top: one.getBoundingClientRect().top - innerHeight / 2, behavior: "instant" }));
      // The divider's own rows, where its box begins.
      const clip = await divider.evaluate((one) => {
        const { x, y, width } = one.getBoundingClientRect();
        const top = y + parseFloat(getComputedStyle(one, "::before").top);
        return { x, y: top, width, height: parseFloat(getComputedStyle(one, "::before").height) };
      });
      const seen = await page.screenshot({ clip });
      const hidden = await page.addStyleTag({ content: "#guide .found::before, #guide .room::before, #guide [data-parted]::before { visibility: hidden !important }" });
      expect(seen.equals(await page.screenshot({ clip })), `${line}: its divider is drawn`).toBe(false);
      await hidden.evaluate((style) => (style as HTMLStyleElement).remove());
    }
  });
}

/** Presses an entry of the contents and comes back once the page stands. */
const go = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    document.querySelector<HTMLElement>(`.guide-lists a[href="#${id}"]`)!.click();
    let last = -1;
    for (let still = 0; still < 30; ) {
      await new Promise(requestAnimationFrame);
      still = scrollY === last && !("going" in document.documentElement.dataset) ? still + 1 : 0;
      last = scrollY;
    }
  }, id);

for (const { size, ratio } of [{ size: "laptop", ratio: 1.25 }, { size: "tablet", ratio: 2 }, { size: "phone", ratio: 3 }]) {
  test.describe(`at pixel ratio ${ratio}`, () => {
    test.use({ deviceScaleFactor: ratio });
    for (const { slug, name } of themes) {
      test(`shows not one row of the band of ${name} after a press`, async ({ page }, info) => {
        test.skip(info.project.name !== size, `the ${size}'s own ratio`);
        test.slow();
        await open(page, slug);
        for (const id of ["guide-colours", "guide-typography", "guide-motion", "guide-button", "guide-radio", "guide-empty"]) {
          await go(page, id);
          // The rows of pixels just past the edge the band lies behind: the window's own, or the bar's.
          const edge = size === "laptop" ? 0 : await page.locator(".guide-contents").evaluate((bar) => bar.getBoundingClientRect().bottom);
          const rows = () => page.screenshot({ clip: { x: 0, y: edge, width: page.viewportSize()!.width, height: 4 }, scale: "device" });
          const seen = await rows();
          const hidden = await page.addStyleTag({ content: "#guide .found::before, #guide .room::before { visibility: hidden !important }" });
          const bare = await rows();
          await hidden.evaluate((style) => (style as HTMLStyleElement).remove());
          expect(seen.equals(bare), `${id}: the band is seen`).toBe(true);
        }
      });
    }
  });
}

// On a phone lying on its side the band of the contents' place is behind the bar, and with it the
// end of the entry before. Scrolled a little and back, the contents still name the one pressed.
test("names the entry pressed and not the one hidden behind the bar", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "the size is set here");
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, themes[0].slug);
  const named = () => page.locator('.guide-lists a[aria-current="location"]').getAttribute("href");
  for (const id of ["guide-typography", "guide-icons", "guide-radio", "guide-empty"]) {
    await go(page, id);
    // Down and back, a few frames each, as a finger does.
    for (const by of [1, 24, -25]) {
      await page.evaluate(async (by) => {
        scrollBy({ top: by, behavior: "instant" });
        for (let frame = 0; frame < 6; frame++) await new Promise(requestAnimationFrame);
      }, by);
    }
    expect(await named(), id).toBe(`#${id}`);
  }
});
