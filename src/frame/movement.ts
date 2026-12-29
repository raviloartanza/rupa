// The one way from a page of a theme to another (DESIGN.md, Theme page): the page in view slides
// aside and melts into the theme's ground while the new one comes from the other side. The
// browser pictures both (a view transition), so that nothing in either page is moved: what is
// fixed or stuck in a page stays as it is. The styles are in app/frame/layout.tsx. Where the
// browser has no such thing, or nothing of the frame is seen, the new page is there at once.

import { PAGES, type Page } from "../engine/pages";
import { pressThrough } from "../press";
import type { Movement } from "./pager";

/** As long as the first picture of a way stands before it moves (in app/frame/layout.tsx too):
    turned back, the way is laid again once it is as far back as this. */
const HOLD = 50;

const pictured = (animation: Animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition");

/** `swap` puts a page in view at once. */
export function movePages(from: Page, to: Page, swap: (page: Page) => void): Movement & { done: Promise<void> } {
  const root = document.documentElement;
  let heading = to;
  if (!document.startViewTransition || document.hidden) {
    swap(to);
    return { done: Promise.resolve(), turn: () => swap((heading = heading === to ? from : to)), finish() {} };
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.dataset.moving = calm ? "calm" : PAGES.indexOf(to) > PAGES.indexOf(from) ? "on" : "back";
  let laid = to;
  const lay = (page: Page) => {
    if (laid !== page) swap((laid = page));
  };
  const transition = document.startViewTransition(() => swap(to));
  // A press does not wait for the way to have ended.
  pressThrough(transition);
  let animations: Animation[] = [];
  let watching = 0;
  const run = () => {
    for (const animation of animations) animation.reverse();
    cancelAnimationFrame(watching);
    const look = () => {
      if (heading !== from) return;
      if (animations.every((animation) => Number(animation.currentTime) <= HOLD)) {
        lay(from);
        transition.skipTransition();
      } else watching = requestAnimationFrame(look);
    };
    watching = requestAnimationFrame(look);
  };
  void transition.ready.then(
    () => {
      animations = document.getAnimations().filter(pictured);
      if (heading !== to) run();
    },
    () => {},
  );
  return {
    turn() {
      heading = heading === to ? from : to;
      if (animations.length) run();
    },
    finish: () => transition.skipTransition(),
    done: transition.finished.finally(() => {
      cancelAnimationFrame(watching);
      // However it ended, the page it was headed for is the one that stands.
      lay(heading);
      delete root.dataset.moving;
    }),
  };
}
