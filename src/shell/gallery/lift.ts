// Lift off the rail (DESIGN.md, Effects): the cloth comes off its clips, its hanger swings
// empty, its neighbours close the gap, and the cloth travels until it is the frame of the
// fitting room. On the way back it hangs itself up again in its place. Any press on the
// way goes straight there.
import { DURATION, EMPTIED, gsap, isReduced, UNCLIP } from "../../motion";
import { swinging } from "../../motion/swing";
import { arrived, leave, placeLeft, returned, travel, travelled } from "../travel";

/** The panels on the same rail, and where this one stands among them. */
function row(item: HTMLElement) {
  const shown = [...item.parentElement!.children].filter((other): other is HTMLElement => !(other as HTMLElement).dataset.off);
  const at = shown.indexOf(item);
  const gap = parseFloat(getComputedStyle(item.parentElement!).columnGap) || 0;
  return { before: shown.slice(0, at), after: shown.slice(at + 1), half: (item.offsetWidth + gap) / 2 };
}

const onRail = (item: HTMLElement) => item.closest<HTMLElement>(".rail-view")?.dataset.arrangement === "rail";

export function liftOff(item: HTMLElement, go: () => void) {
  if ("lifted" in item.dataset) return;
  leave();
  item.dataset.lifted = "";
  if (isReduced()) return void travel("lift", go);

  const hanger = item.querySelector<SVGElement>(".hanger")!;
  // The hanger swings from its hook, empty. A scene drawn over the rail reads the angle.
  const swing = swinging((angle) => {
    item.dataset.swing = angle.toFixed(2);
    hanger.style.rotate = `${angle}deg`;
  });
  swing.push(EMPTIED);
  gsap.to(item.querySelector(".hem"), {
    keyframes: [
      { y: 9, duration: UNCLIP * 0.35, ease: "gather" },
      { y: -16, scale: 1.04, duration: UNCLIP * 0.65, ease: "settle" },
    ],
  });
  if (onRail(item)) {
    const { before, after, half } = row(item);
    gsap.to(before, { x: half, duration: DURATION.sheet, ease: "settle" });
    gsap.to(after, { x: -half, duration: DURATION.sheet, ease: "settle" });
  }

  const waiting = new AbortController();
  const leaveNow = () => {
    if (waiting.signal.aborted) return;
    waiting.abort();
    window.clearTimeout(timer);
    swing.stop();
    travel("lift", go);
  };
  const timer = window.setTimeout(leaveNow, UNCLIP * 1000);
  for (const type of ["pointerdown", "keydown", "wheel"]) {
    window.addEventListener(type, leaveNow, { capture: true, passive: true, signal: waiting.signal });
  }
}

/**
 * Called as the gallery is drawn again after a fitting room. Returns what takes back
 * what it set, should the gallery be taken down before it is done.
 */
export function hangUp(item: HTMLElement, { push }: { push(item: Element, velocity: number): void }) {
  // The way back leads to the same place: the wall, scrolled as it was left.
  window.scrollTo({ top: placeLeft().top, behavior: "instant" });
  const carried = document.documentElement.dataset.travel === "hang";
  const reduced = isReduced();
  if (carried) item.dataset.lifted = "";
  arrived();

  if (!reduced && onRail(item)) {
    const { before, after, half } = row(item);
    // The neighbours make room as it comes.
    gsap.fromTo(before, { x: half }, { x: 0, duration: carried ? DURATION.scene : DURATION.sheet, ease: "settle" });
    gsap.fromTo(after, { x: -half }, { x: 0, duration: carried ? DURATION.scene : DURATION.sheet, ease: "settle" });
  }
  // Without the browser's travel (its back button), the cloth is hung up from above.
  if (!carried && !reduced) {
    gsap.from(item.querySelector(".hem"), { y: -80, opacity: 0, duration: DURATION.sheet, ease: "settle", clearProps: "all" });
  }

  let gone = false;
  void travelled().then(() => {
    if (gone) return;
    delete item.dataset.lifted;
    returned();
    push(item, carried ? 70 : 46);
  });
  return () => {
    gone = true;
    delete item.dataset.lifted;
  };
}
