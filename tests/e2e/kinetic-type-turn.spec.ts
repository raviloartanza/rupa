// A turn from one word to another, filmed frame by frame with the clock held: every letter thins
// to a hairline, travels, and opens as its new letter (docs/research/theme-styles.md, A turn).
import { expect, test, type Page } from "@playwright/test";
import { ready } from "./frame-page";

type Seen = { id: number; glyph: string; opacity: number; x: number; y: number; tall: number };
type Line = { id: number; thick: number; area: number };
type Picture = { letters: Seen[]; lines: Line[] };

const FPS = 60;

test.beforeEach(({ page }) => {
  test.skip(page.viewportSize()!.width === 820, "a laptop and a phone tell it");
  // Filmed frame by frame: hundreds of moments, each sought and read back.
  test.slow();
});

/** The page with its clock held, the word set in its face. */
async function held(page: Page) {
  await page.addInitScript(() => (window.rupaHeld = true));
  await page.goto("/frame/kinetic-type");
  await ready(page);
  await page.waitForFunction(() => window.rupaClock);
  await expect
    .poll(() => page.evaluate(() => (window.rupaClock!.seek(0), (document.querySelector("[data-poster] .letters > span") as HTMLElement | null)?.style.fontFamily ?? "")), { timeout: 30_000 })
    .toContain("Roboto Flex");
}

/** The pictures of `seconds` from `from` on, of the letters and hairlines that show under `holder`. */
const film = (page: Page, holder: string, from: number, seconds: number) =>
  page.evaluate(
    ({ holder, from, seconds, fps }) => {
      const world = window as unknown as { ids?: WeakMap<Element, number>; named?: number };
      const ids = (world.ids ??= new WeakMap());
      const id = (one: Element) => ids.get(one) ?? (ids.set(one, (world.named = (world.named ?? 0) + 1)), world.named!);
      const shown = (one: HTMLElement) => one.style.visibility !== "hidden";
      return Array.from({ length: Math.round(seconds * fps) + 1 }, (_, step) => {
        window.rupaClock!.seek(from + step / fps);
        const root = document.querySelector(holder)!;
        return {
          letters: [...root.querySelectorAll<HTMLElement>(".letters > span")].filter(shown).map((one) => {
            const [, x, y] = one.style.transform.match(/^translate\(([-\d.]+)px, ([-\d.]+)px\)/)!;
            const [, tall] = one.style.transform.match(/scale\([-\d.]+, ([-\d.]+)\)$/)!;
            return { id: id(one), glyph: one.textContent!, opacity: one.style.opacity === "" ? 1 : Number(one.style.opacity), x: Number(x), y: Number(y), tall: Number(tall) };
          }),
          lines: [...root.querySelectorAll<HTMLElement>(".letters > i")].filter((one) => shown(one) && Number(one.style.opacity) > 0.01).map((one) => {
            const box = one.getBoundingClientRect();
            return { id: id(one), thick: Number(one.style.transform.match(/scale\(([-\d.]+)/)![1]), area: box.width * box.height };
          }),
        };
      });
    },
    { holder, from, seconds, fps: FPS },
  ) as Promise<Picture[]>;

/** Each letter's own pictures, by the element it is drawn with. */
function byLetter(pictures: Picture[]) {
  const all = new Map<number, (Seen & { at: number })[]>();
  pictures.forEach(({ letters }, at) => letters.forEach((one) => all.set(one.id, [...(all.get(one.id) ?? []), { ...one, at }])));
  return [...all.values()];
}

/** What a turn never does: change a glyph that is seen, jump, sink, or draw a line thick. */
function sound(pictures: Picture[], wide: number) {
  for (const own of byLetter(pictures)) {
    own.slice(1).forEach((now, i) => {
      const before = own[i];
      if (now.at !== before.at + 1) return;
      const said = `${before.glyph} to ${now.glyph} at picture ${now.at}`;
      if (now.glyph !== before.glyph) expect(Math.max(now.opacity, before.opacity), `seen while it changes: ${said}`).toBeLessThan(0.01);
      expect(Math.abs(now.opacity - before.opacity), `fades at once: ${said}`).toBeLessThan(0.35);
      expect(Math.hypot(now.x - before.x, now.y - before.y), `jumps: ${said}`).toBeLessThan(wide * 0.12);
      expect(Math.abs(now.tall - before.tall) / Math.max(now.tall, before.tall, 0.01), `changes height at once: ${said}`).toBeLessThan(0.2);
    });
  }
  for (const { lines } of pictures) {
    for (const line of lines) {
      expect(line.thick).toBeLessThanOrEqual(6);
      // Drawn, not only asked for: a line a finger's length at the least.
      expect(line.area).toBeGreaterThan(40);
    }
  }
}

/** Gives a word by itself another word, and waits for its letters to be measured. */
async function say(page: Page, word: string) {
  await page.locator(".setting .line").first().evaluate((one, word) => one.setAttribute("data-word", word), word);
  await page.waitForTimeout(600);
}

test("every letter of a word by itself thins to a hairline and opens as its new one, the ones both words hold too", async ({ page }) => {
  await held(page);
  const line = ".setting .line";
  await page.locator(line).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await say(page, "PRESS");
  await film(page, line, 0, 4);
  const wide = await page.locator(line).first().evaluate((one) => one.clientWidth);

  await say(page, "POSTER");
  const pictures = await film(page, line, 4, 3);

  const letters = byLetter(pictures);
  expect(letters).toHaveLength(6);
  letters.forEach((own, i) => {
    expect(Math.min(...own.map((one) => one.opacity)), `letter ${i} is never a line`).toBeLessThan(0.01);
    const tall = own.map((one) => one.tall);
    expect(Math.min(...tall), `letter ${i} sinks`).toBeGreaterThan(0.7 * Math.min(tall[0], tall.at(-1)!));
  });
  sound(pictures, wide);
  expect(Math.max(...pictures.map(({ lines }) => lines.length)), "no hairline is drawn").toBeGreaterThan(3);
  expect(pictures.at(-1)!.letters.map((one) => one.glyph).join("")).toBe("POSTER");
  expect(pictures.at(-1)!.letters.every((one) => one.opacity === 1)).toBe(true);
  expect(pictures.at(-1)!.lines).toEqual([]);

  // Back again, to a shorter word: the letters too many go with their lines.
  await say(page, "INK");
  const shorter = await film(page, line, 7, 3);
  sound(shorter, wide);
  expect(shorter.at(-1)!.letters.map((one) => one.glyph).join("")).toBe("INK");
  expect(shorter.at(-1)!.lines).toEqual([]);
});

test("turns back midway from where each letter is", async ({ page }) => {
  await held(page);
  const line = ".setting .line";
  await page.locator(line).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await say(page, "PRESS");
  await film(page, line, 0, 4);
  const wide = await page.locator(line).first().evaluate((one) => one.clientWidth);

  const pictures: Picture[] = [];
  let at = 4;
  for (const [word, seconds] of [["POSTER", 0.45], ["PRESS", 0.3], ["POSTER", 0.7], ["PRESS", 3]] as const) {
    await say(page, word);
    pictures.push(...(await film(page, line, at, seconds)).slice(pictures.length ? 1 : 0));
    at += seconds;
  }

  sound(pictures, wide);
  expect(pictures.at(-1)!.letters.map((one) => one.glyph).join("")).toBe("PRESS");
  expect(pictures.at(-1)!.letters.every((one) => one.opacity === 1)).toBe(true);
  expect(pictures.at(-1)!.lines).toEqual([]);
});

test("turns the poster soundly, pressed several times quickly", async ({ page }) => {
  await held(page);
  const shown = "[data-poster] [data-view]:not([data-off]):not([inert])";
  await film(page, "[data-poster]", 0, 3);
  const wide = page.viewportSize()!.width;

  const pictures: Picture[] = [];
  let at = 3;
  for (const [to, seconds] of [[1, 0.2], [2, 0.6], [0, 0.15], [1, 0.9], [2, 3], [0, 3], [1, 3]] as const) {
    await page.evaluate((to) => (document.querySelector(`[data-poster] [data-view]:not([inert]) [data-to="${to}"]`) as HTMLElement).click(), to);
    pictures.push(...(await film(page, "[data-poster]", at, seconds)).slice(1));
    at += seconds;
  }

  sound(pictures, wide);
  const last = await film(page, shown, at, 0);
  // By its letters, not their order: an element is made when its letter first shows.
  expect(last[0].letters.map((one) => one.glyph).sort().join("")).toBe([..."PRESS"].sort().join(""));
  expect(last[0].letters.every((one) => one.opacity === 1)).toBe(true);
  expect(last[0].lines).toEqual([]);
});
