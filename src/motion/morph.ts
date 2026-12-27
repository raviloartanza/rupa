// Menus and sheets (DESIGN.md, Motion, "Nothing blinks"): each grows out of the control that
// opens it and goes back into it, and one that takes another's place takes over its shape.
// The browser's popover does the showing and the hiding; the Web Animations API moves the
// box and clips it, so that nothing in it is stretched, and turns round from wherever it is.
import { CURVE, DURATION } from "./names";
import { isReduced } from "./reduced";
import { between, frameOf, poseOf, shownBy, type Box, type Pose } from "./shape";

/** What is under way on an element: from which pose to which. */
const running = new WeakMap<Element, { from: Pose; to: Pose; move: Animation; fade: Animation }>();
/** What a dialog was opened from. */
const openers = new WeakMap<Element, Element>();

const boxOf = (element: Element): Box => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

const openerOf = (element: Element) =>
  openers.get(element) ?? (element.id ? document.querySelector(`[popovertarget="${CSS.escape(element.id)}"]:not([popovertargetaction="hide"])`) : null);

/** The box of what opens an element, where there is one to be seen. */
const sourceOf = (element: Element) => {
  const opener = openerOf(element);
  const box = opener && boxOf(opener);
  return box && box.width && box.height ? box : undefined;
};

/** The shape an element shows at this moment: its box, or what a movement has made of it. */
function shapeNow(element: Element): Box {
  const box = boxOf(element);
  const run = running.get(element);
  if (!run) return box;
  const pose = between(run.from, run.to, run.move.effect!.getComputedTiming().progress ?? 1);
  // The box already stands where the movement has taken it.
  return shownBy(box, { ...pose, x: 0, y: 0 });
}

const stop = (element: Element) => {
  const run = running.get(element);
  run?.move.cancel();
  run?.fade.cancel();
  running.delete(element);
};

/** The way back into its button is a little shorter than the way out of it. */
const BACK = 0.8;

/** Takes an element from one shape to another, both boxes of the screen, as its opacity runs. */
function shift(element: HTMLElement, from: Box, to: Box, opacity: Keyframe[], large: boolean, back = false) {
  stop(element);
  // Where the element stands by itself.
  const box = boxOf(element);
  const [start, end] = [poseOf(box, from), poseOf(box, to)];
  const radius = getComputedStyle(element).borderRadius;
  const duration = (large ? DURATION.breathe : DURATION.small) * 1000 * (back ? BACK : 1);
  const move = element.animate([frameOf(start, radius), frameOf(end, radius)], { duration, easing: `cubic-bezier(${CURVE.settle})`, fill: "both" });
  const fade = element.animate(opacity, { duration, fill: "both" });
  running.set(element, { from: start, to: end, move, fade });
  // What the movement ends in is what the styles say: nothing of it is left on the element.
  void move.finished.then(
    () => stop(element),
    () => {},
  );
}

const opacityOf = (element: Element) => Number(getComputedStyle(element).opacity);

/** A movement over much of the window takes the longer time (DESIGN.md, Motion). */
const isLarge = (box: Box) => box.width * box.height > window.innerWidth * window.innerHeight * 0.15;

/** What one press sets off: at most one that opens, and any that leave with their shapes. */
type Change = { opening?: { element: HTMLElement; was?: Box; opacity: number }; closing: { element: HTMLElement; was: Box; opacity: number }[] };
let change: Change | undefined;

function run() {
  const { opening, closing } = change!;
  change = undefined;
  // The one whose place is taken: not one that holds the new one, or stands in it.
  const left = opening && closing.find(({ element }) => !element.contains(opening.element) && !opening.element.contains(element));
  let own: Box | undefined;
  if (opening) {
    const { element } = opening;
    stop(element);
    own = boxOf(element);
    const from = opening.was ?? left?.was ?? sourceOf(element) ?? own;
    // Taking another's place, it covers it in a short stretch of the way: faded in over the
    // whole of it, the words of both would be read through each other for as long.
    const appear = left
      ? [{ opacity: opening.opacity }, { opacity: opening.opacity, offset: 0.2 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }]
      : [{ opacity: opening.opacity }, { opacity: 1, offset: 0.4 }, { opacity: 1 }];
    shift(element, from, own, appear, isLarge(own));
  }
  for (const { element, was, opacity } of closing) {
    element.inert = true;
    const taken = element === left?.element;
    // Under the one that takes its place it stays whole until that one covers it, or both
    // would be seen through, and it is gone before the end: what of it is larger shows round
    // the new one.
    const away = taken
      ? [{ opacity }, { opacity, offset: 0.55 }, { opacity: 0, offset: 0.8 }, { opacity: 0 }]
      : [{ opacity }, { opacity, offset: 0.3 }, { opacity: 0 }];
    // Under the one that takes its place it goes as that one comes, and in that one's time.
    shift(element, was, (taken ? own : sourceOf(element)) ?? was, away, isLarge(taken ? own! : was), !taken);
  }
}

const gather = () => {
  if (change) return change;
  change = { closing: [] };
  // After the browser has shown and hidden what it will, and before it draws.
  requestAnimationFrame(run);
  return change;
};

/** Put on a popover as its `onBeforeToggle`. */
export function morphPopover(event: { newState: string; currentTarget: EventTarget & Element }) {
  const element = event.currentTarget as HTMLElement;
  if (event.newState === "open") element.inert = false;
  if (isReduced()) return;
  if (event.newState === "open" && change?.closing.some((one) => one.element === element)) {
    // Shut and opened again before anything was drawn: it never went (press.ts).
    change.closing = change.closing.filter((one) => one.element !== element);
  } else if (event.newState === "open") {
    // Opened again while it was still leaving: it goes on from the shape it has.
    const was = running.has(element) ? shapeNow(element) : undefined;
    gather().opening = { element, was, opacity: was ? opacityOf(element) : 0 };
  } else gather().closing.push({ element, was: shapeNow(element), opacity: opacityOf(element) });
}

/**
 * A dialog that has just been shown grows out of what opened it. It goes back into `back`,
 * which is another where what opened it is gone by then.
 */
export function growDialog(dialog: HTMLDialogElement, opener: Element | null, back: Element | null = opener) {
  dialog.inert = false;
  if (back) openers.set(dialog, back);
  if (isReduced()) return;
  const own = boxOf(dialog);
  const from = opener && boxOf(opener);
  shift(dialog, from && from.width && from.height ? from : own, own, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], true);
}

/** Put on a dialog as its `onClose`: it goes back into what opened it. */
export function shrinkDialog(dialog: HTMLDialogElement) {
  dialog.inert = true;
  if (isReduced()) return;
  const was = shapeNow(dialog);
  // Closed already, its styles say nothing of how it stood: seen whole, or part way in.
  const opacity = running.has(dialog) ? opacityOf(dialog) : 1;
  shift(dialog, was, sourceOf(dialog) ?? was, [{ opacity }, { opacity, offset: 0.3 }, { opacity: 0 }], true, true);
}
