import { useLayoutEffect, type RefObject } from "react";
import { CURVE, DURATION } from "../motion/names";
import { isReduced } from "../motion/reduced";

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
 * Items of a bar whose words come, go, and change width slide to their new places: the page
 * is laid out once, and only their translation moves (DESIGN.md, Motion, "Nothing blinks").
 */
export function useSlide(root: RefObject<HTMLElement | null>, items: string) {
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const seen = new WeakMap<HTMLElement, Seen>();
    let wide = `${window.innerWidth} ${window.innerHeight}`;
    const look = () => {
      // A window that changes its size moves everything, and nothing is to be followed.
      const now = `${window.innerWidth} ${window.innerHeight}`;
      const still = now !== wide || isReduced();
      wide = now;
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
          next.slide = item.animate([{ translate: `${next.dx}px ${next.dy}px` }, { translate: "0px 0px" }], {
            duration: DURATION.small * 1000,
            easing: `cubic-bezier(${CURVE.settle})`,
          });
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
  }, [root, items]);
}

/**
 * A sheet whose rows come and go runs to its new height rather than jumping there. It lies
 * out of the page's flow, so that only the sheet is laid out on the way.
 */
export function useGrow(sheet: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const element = sheet.current;
    if (!element) return;
    let high = element.offsetHeight;
    let wide = `${window.innerWidth} ${window.innerHeight}`;
    let run: Animation | undefined;
    const size = new ResizeObserver(() => {
      if (!run) high = element.offsetHeight;
    });
    const change = new MutationObserver(() => {
      // Where it is now, which may be on its way.
      const from = run ? element.offsetHeight : high;
      run?.cancel();
      run = undefined;
      high = element.offsetHeight;
      const now = `${window.innerWidth} ${window.innerHeight}`;
      const still = now !== wide || isReduced();
      wide = now;
      if (still || !from || !high || from === high) return;
      // Cut, not scrolled, while it is shorter than what it holds.
      run = element.animate(
        [
          { height: `${from}px`, overflowY: "clip" },
          { height: `${high}px`, overflowY: "clip" },
        ],
        { duration: DURATION.small * 1000, easing: `cubic-bezier(${CURVE.settle})` },
      );
      run.onfinish = () => (run = undefined);
    });
    size.observe(element);
    change.observe(element, { childList: true, subtree: true });
    return () => {
      size.disconnect();
      change.disconnect();
      run?.cancel();
    };
  }, [sheet]);
}
