// Which page of a theme is in view in its frame, and how another comes (DESIGN.md, Theme page):
// the new one is built unseen, then one way leads to it, which can be turned back, and is ended
// at once where a third page is asked for. What builds and moves is given to it.

import type { Page } from "../engine/pages";

/** One way from a page to another, under way. `done` resolves once it has ended, wherever. */
export type Movement = { done: Promise<void>; turn(): void; finish(): void };

export type Parts = {
  /** Builds a page unseen. */
  prepare(page: Page): Promise<void>;
  /** A page built, or being built, that will not be shown after all. */
  release(page: Page): void;
  move(from: Page, to: Page): Movement;
  /** A page left behind, once the way from it has ended. */
  left(page: Page): void;
  /** A page that could not be built. */
  failed(page: Page): void;
  /** The way to this page has begun, or been turned back to it. */
  say(page: Page): void;
};

export function createPager(entry: Page, has: readonly Page[], parts: Parts) {
  let current = entry;
  let wanted = entry;
  let building: { page: Page } | undefined;
  let way: { from: Page; to: Page; movement: Movement } | undefined;

  function go(to: Page) {
    const made = { from: current, to, movement: parts.move(current, to) };
    way = made;
    parts.say(to);
    void made.movement.done.then(() => {
      way = undefined;
      current = made.to;
      parts.left(made.from);
      step();
    });
  }

  /** Brings what happens nearer to what was asked last. */
  function step() {
    if (way) {
      if (wanted === way.to) return;
      if (wanted !== way.from) return way.movement.finish();
      way.movement.turn();
      [way.from, way.to] = [way.to, way.from];
      return parts.say(way.to);
    }
    if (building) {
      if (building.page === wanted) return;
      const { page } = building;
      building = undefined;
      parts.release(page);
    }
    if (wanted === current) return;
    const mine = (building = { page: wanted });
    parts.prepare(mine.page).then(
      () => {
        if (building !== mine) return;
        building = undefined;
        go(mine.page);
      },
      () => {
        if (building !== mine) return;
        building = undefined;
        parts.failed(mine.page);
      },
    );
  }

  return {
    ask(page: Page) {
      if (!has.includes(page)) return;
      wanted = page;
      step();
      // Asked for the page it stands on: whoever asked is told where the frame is.
      if (!way && !building && page === current) parts.say(current);
    },
    /** The page in view, or the one the way under way leads to. */
    get page() {
      return way?.to ?? current;
    },
  };
}
