// Movements slowed to a hundredth and read at moments of their own clock, so that no test
// waits for one or judges it by the speed of this machine.
import { expect, type Locator, type Page } from "@playwright/test";

/** From here on every movement of CSS and of the Web Animations API takes a hundred times as long. */
export async function slow(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate", { playbackRate: 0.01 });
}

// The movements the shell makes itself: not the CSS transitions, one of which only keeps a
// closing element on the screen for as long as it moves.
export const moving = (target: Locator) => expect.poll(() => target.evaluate((element) => element.getAnimations().filter((one) => one.constructor === Animation).length)).toBeGreaterThan(0);

/** What an element shows at a moment of its movements: its box, less what is clipped off it. */
export const shapeAt = (target: Locator, at: number) =>
  target.evaluate((element, at) => {
    for (const animation of element.getAnimations().filter((one) => one.constructor === Animation)) {
      animation.pause();
      animation.currentTime = at;
    }
    const box = element.getBoundingClientRect();
    const inset = getComputedStyle(element).clipPath.match(/^inset\((.*?)(?: round .*)?\)$/)?.[1].split(" ").map(parseFloat);
    const [top, right = top, bottom = top, left = right] = inset ?? [0, 0, 0, 0];
    const [cutLeft, cutRight, cutTop, cutBottom] = [left, right, top, bottom].map((cut) => Math.max(0, cut));
    return {
      x: box.x + cutLeft,
      y: box.y + cutTop,
      width: box.width - cutLeft - cutRight,
      height: box.height - cutTop - cutBottom,
      opacity: Number(getComputedStyle(element).opacity),
    };
  }, at);

export const near = (shape: { x: number; y: number; width: number; height: number }, box: { x: number; y: number; width: number; height: number }) => {
  for (const side of ["x", "y", "width", "height"] as const) expect(Math.abs(shape[side] - box[side]), side).toBeLessThan(2);
};

/** A menu or sheet starts to grow in the frame after the one it is shown in (motion/morph.ts). */
export const frames = (page: Page) => page.evaluate(() => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))));

/** The box of an element as it stands by itself, with no movement on it. */
export const restingBox = async (target: Locator) => {
  await frames(target.page());
  return target.evaluate((element) => {
    for (const animation of element.getAnimations().filter((one) => one.constructor === Animation)) animation.finish();
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });
};

/** Long past the end of any movement, on the movement's own clock. */
export const END = 10_000;
