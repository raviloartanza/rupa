// What lays itself out anew runs to where it has gone (DESIGN.md, Motion, "Nothing blinks"):
// the page is laid out once, and only a translation moves, or the box of something that
// lies out of the page's flow.
import { CURVE, DURATION } from "./names";
import { isReduced } from "./reduced";

const move = { duration: DURATION.small * 1000, easing: `cubic-bezier(${CURVE.settle})` };

/** Says whether what has changed is the window: then everything moves, and nothing is followed. */
function windowWatch() {
  const size = () => `${window.innerWidth} ${window.innerHeight}`;
  let last = size();
  return () => {
    const now = size();
    const changed = now !== last;
    last = now;
    return changed;
  };
}

/** Where an item stands in its root, from the middle of it, whatever is moving it. */
function placeOf(item: HTMLElement, root: HTMLElement) {
  // A root that is centred grows to both sides, and its items with it.
  let x = -root.offsetWidth / 2;
  let y = 0;
  for (let element: HTMLElement | null = item; element && element !== root; element = element.offsetParent as HTMLElement | null) {
    x += element.offsetLeft;
    y += element.offsetTop;
  }
  return { x, y };
}

type Seen = { x: number; y: number; dx: number; dy: number; slide?: Animation };

/**
 * Items of a bar whose words come, go, and change width slide to their new places. Returns
 * what ends the watch.
 */
export function watchSlides(box: HTMLElement, items: string) {
  const seen = new WeakMap<HTMLElement, Seen>();
  const resized = windowWatch();
  const look = () => {
    const still = resized() || isReduced();
    for (const item of box.querySelectorAll<HTMLElement>(items)) {
      // What stands nowhere has no place to come from, and a menu of the bar is no item of
      // it: it lies over the page, where it was put.
      if (!item.offsetWidth || item.popover !== null) {
        seen.delete(item);
        continue;
      }
      const { x, y } = placeOf(item, box);
      const last = seen.get(item);
      if (last && last.x === x && last.y === y) continue;
      const next: Seen = { x, y, dx: 0, dy: 0 };
      if (last && !still) {
        // What is left of a slide that is under way, from which this one goes on.
        const left = last.slide?.playState === "running" ? 1 - (last.slide.effect!.getComputedTiming().progress ?? 1) : 0;
        [next.dx, next.dy] = [last.x + last.dx * left - x, last.y + last.dy * left - y];
        last.slide?.cancel();
        next.slide = item.animate([{ translate: `${next.dx}px ${next.dy}px` }, { translate: "0px 0px" }], move);
      }
      seen.set(item, next);
    }
  };
  look();
  const size = new ResizeObserver(look);
  size.observe(box);
  const change = new MutationObserver(look);
  change.observe(box, { childList: true, subtree: true, characterData: true });
  return () => {
    size.disconnect();
    change.disconnect();
  };
}

/**
 * A sheet whose rows come and go runs to its new height rather than jumping there. It lies
 * out of the page's flow, so that only the sheet is laid out on the way. Returns what ends
 * the watch.
 */
export function watchHeight(sheet: HTMLElement) {
  let high = sheet.offsetHeight;
  const resized = windowWatch();
  let run: Animation | undefined;
  const size = new ResizeObserver(() => {
    if (!run) high = sheet.offsetHeight;
  });
  const change = new MutationObserver(() => {
    // Where it is now, which may be on its way.
    const from = run ? sheet.offsetHeight : high;
    run?.cancel();
    run = undefined;
    high = sheet.offsetHeight;
    if (resized() || isReduced() || !from || !high || from === high) return;
    // Cut, not scrolled, while it is shorter than what it holds.
    run = sheet.animate(
      [
        { height: `${from}px`, overflowY: "clip" },
        { height: `${high}px`, overflowY: "clip" },
      ],
      move,
    );
    run.onfinish = () => (run = undefined);
  });
  size.observe(sheet);
  change.observe(sheet, { childList: true, subtree: true });
  return () => {
    size.disconnect();
    change.disconnect();
    run?.cancel();
  };
}

/** A line that stands by itself runs from the width it had to the one of its new words. */
export function runWidth(line: HTMLElement, from: number, to: number) {
  if (isReduced()) return;
  const held = { whiteSpace: "nowrap", overflow: "clip" };
  line.animate([{ width: `${from}px`, ...held }, { width: `${to}px`, ...held }], move);
}
