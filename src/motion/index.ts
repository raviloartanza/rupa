// The motion of the shell: GSAP with the names of DESIGN.md (Motion). No component calls
// GSAP with numbers of its own. Each curve is an ease under its name: "settle", "travel".
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { CURVE, DURATION, GATHER } from "./names";
import { isReduced } from "./reduced";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase, Flip);
  for (const [name, curve] of Object.entries(CURVE)) CustomEase.create(name, curve);
}

export { Flip, gsap };
export * from "./names";
export { isReduced };

/** Ends the way up that is under way. */
let letGo = () => {};

const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

/**
 * A list that has just got shorter may end above the reader, and the browser would put them
 * at its end in one frame. The room is held under it while they are taken up there.
 */
function takeUp(list: HTMLElement, from: number) {
  letGo();
  const top = list.getBoundingClientRect().top + window.scrollY;
  const to = Math.max(0, top + list.offsetHeight - window.innerHeight);
  if (to >= from) return;
  // A margin: a height of its own would pull the rows of the list apart.
  list.style.marginBottom = `${from + window.innerHeight - top - list.offsetHeight}px`;
  const put = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
  put(from);
  const at = { y: from };
  const way = gsap.to(at, { y: to, duration: DURATION.fly, ease: "travel", onUpdate: () => put(at.y), onComplete: () => letGo() });
  const gone = new AbortController();
  letGo = () => {
    letGo = () => {};
    way.kill();
    gone.abort();
    list.style.marginBottom = "";
  };
  // The reader's own scroll wins, and the room below goes once they are above it.
  const listen = { passive: true, signal: gone.signal };
  for (const type of ["wheel", "touchmove"] as const) window.addEventListener(type, () => way.kill(), listen);
  // So do the keys that scroll, but not in a field, where they move the caret.
  window.addEventListener("keydown", (event) => SCROLL_KEYS.includes(event.key) && !(event.target as Partial<Element>).closest?.("input, textarea") && way.kill(), listen);
  window.addEventListener("scroll", () => window.scrollY <= to && letGo(), listen);
}

/**
 * Gathering (DESIGN.md, Effects), for what the DOM holds: those that stay fly to their new
 * places, and those that leave go dark. Call it before the change, and what it returns
 * after it. An element leaves by no longer being displayed.
 */
export function gathering(items: readonly Element[], list: HTMLElement) {
  if (isReduced()) return () => {};
  const state = Flip.getState(items);
  const from = window.scrollY;
  return () => {
    Flip.from(state, {
      duration: DURATION.fly,
      ease: "travel",
      stagger: { amount: Math.min(GATHER.most, items.length * GATHER.each) },
      absoluteOnLeave: true,
      onEnter: (entered) => gsap.fromTo(entered, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: DURATION.light, ease: "settle" }),
      onLeave: (left) => gsap.to(left, { opacity: 0, scale: 0.92, duration: DURATION.light, ease: "settle" }),
    });
    takeUp(list, from);
  };
}
