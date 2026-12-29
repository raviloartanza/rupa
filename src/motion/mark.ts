// The mark of a choice (DESIGN.md, Motion, "Nothing blinks"): one element of a group that
// lies under what is chosen and travels to the new choice from wherever it is.
import { CURVE, DURATION } from "./names";
import { isReduced } from "./reduced";

/** How long a mark is on its way, and how it goes: a choice's, unless it goes with something. */
export type Travel = { duration?: number; curve?: string };

/** Lays a group's mark, its child of the class `choice-mark`, under what `chosen` names. */
export function layMark(group: HTMLElement, chosen: string, { duration = DURATION.small, curve = CURVE.settle }: Travel = {}) {
  const mark = group.querySelector<HTMLElement>(":scope > .choice-mark");
  if (!mark) return;
  const item = group.querySelector<HTMLElement>(chosen);
  // Nothing chosen, or not on the screen: what is chosen wears its own fill.
  if (!item?.offsetWidth) return void delete group.dataset.marked;
  // Where it is now, which may be on its way.
  const was = group.dataset.marked !== undefined ? mark.getBoundingClientRect() : undefined;
  mark.getAnimations().forEach((travel) => travel.cancel());
  const [translate, width, height] = [`${item.offsetLeft}px ${item.offsetTop}px`, `${item.offsetWidth}px`, `${item.offsetHeight}px`];
  Object.assign(mark.style, { translate, width, height });
  group.dataset.marked = "";
  if (!was?.width || isReduced()) return;
  const is = mark.getBoundingClientRect();
  const [x, y, wide, high] = [was.x - is.x, was.y - is.y, was.width / is.width, was.height / is.height];
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && Math.abs(wide - 1) < 0.01 && Math.abs(high - 1) < 0.01) return;
  mark.animate(
    [
      { translate: `${item.offsetLeft + x}px ${item.offsetTop + y}px`, scale: `${wide} ${high}` },
      { translate, scale: "1 1" },
    ],
    { duration: duration * 1000, easing: `cubic-bezier(${curve})` },
  );
}
