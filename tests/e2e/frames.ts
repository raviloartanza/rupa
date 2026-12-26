// A movement looked at a frame at a time: the page's own transitions and animations are held
// and set to a moment, and the pictures of one moment and the next are compared.
import type { CDPSession, Page } from "@playwright/test";
import sharp from "sharp";

export type Box = { x: number; y: number; width: number; height: number };
type Picture = { data: Buffer; width: number; height: number };

/** How many moments a movement is looked at, after the one it starts from. */
const MOMENTS = 12;

export const picture = async (page: Page): Promise<Picture> => {
  const { data, info } = await sharp(await page.screenshot({ scale: "css", animations: "allow", caret: "hide" }))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

/** How much two pictures differ, inside a box and outside it: the mean of each channel, 0 to 255. */
export function differ(a: Picture, b: Picture, box: Box) {
  const sum = [0, 0];
  const count = [0, 0];
  for (let y = 0, i = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++, i += 3) {
      const at = x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height ? 0 : 1;
      sum[at] += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
      count[at] += 3;
    }
  }
  return { inside: sum[0] / (count[0] || 1), outside: sum[1] / (count[1] || 1) };
}

const frame = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** A page whose movements barely go by themselves, so that each is held where it starts. */
export async function hold(page: Page) {
  const session: CDPSession = await page.context().newCDPSession(page);
  await session.send("Animation.enable");
  const rate = (playbackRate: number) => session.send("Animation.setPlaybackRate", { playbackRate });
  await rate(0.001);
  // What already moved when something new began goes on beside it, as it would on the page.
  const mark = () => page.evaluate(() => ((window as unknown as { held: Map<Animation, number> }).held = new Map(document.getAnimations().map((one) => [one, Number(one.currentTime)]))));
  const set = (part: number) =>
    page.evaluate((part) => {
      const { held } = window as unknown as { held: Map<Animation, number> };
      const moving = document.getAnimations();
      const till = (one: Animation) => Number(one.effect!.getComputedTiming().endTime);
      const since = (one: Animation) => held.get(one) ?? 0;
      // An endless one, which no press began, is left as it is.
      const end = Math.max(0, ...moving.map((one) => till(one) - since(one)).filter(Number.isFinite));
      for (const one of moving) {
        if (!Number.isFinite(till(one))) continue;
        one.pause();
        // Short of its end, where what it holds would let go of it.
        one.currentTime = Math.min(since(one) + part * end, till(one) - 0.01);
      }
    }, part);
  return {
    /** The page's movements go by themselves again. */
    release: () => rate(1),
    /**
     * The page before `act`, at each moment of what `act` set going up to `until` of it, and at rest
     * if that is all of it: a picture each, or whatever `look` sees.
     */
    async watch<T = Picture>(act: () => Promise<unknown>, until = 1, look = () => picture(page) as Promise<T>) {
      const frames = [await look()];
      await mark();
      await act();
      await frame(page);
      for (let i = 0; i <= MOMENTS * until; i++) {
        await set(i / MOMENTS);
        await frame(page);
        frames.push(await look());
      }
      if (until === 1) {
        await page.evaluate(() => document.getAnimations().forEach((one) => Number.isFinite(one.effect!.getComputedTiming().endTime) && one.finish()));
        await frame(page);
        frames.push(await look());
      }
      return frames;
    },
  };
}
