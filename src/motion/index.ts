// The motion of the shell: GSAP with the names of DESIGN.md (Motion). No component calls
// GSAP with numbers of its own. Each curve is an ease under its name: "settle", "travel".
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { CURVE, DURATION, GATHER } from "./names";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase, Flip);
  for (const [name, curve] of Object.entries(CURVE)) CustomEase.create(name, curve);
}

export { Flip, gsap };
export * from "./names";

/** True where the visitor asks for less motion (DESIGN.md, Reduced motion). */
export const isReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Gathering (DESIGN.md, Effects), for what the DOM holds: those that stay fly to their new
 * places, and those that leave go dark. Call it before the change, and what it returns
 * after it. An element leaves by no longer being displayed.
 */
export function gathering(items: readonly Element[]) {
  if (isReduced()) return () => {};
  const state = Flip.getState(items);
  return () => {
    Flip.from(state, {
      duration: DURATION.fly,
      ease: "travel",
      stagger: { amount: Math.min(GATHER.most, items.length * GATHER.each) },
      absoluteOnLeave: true,
      onEnter: (entered) => gsap.fromTo(entered, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: DURATION.light, ease: "settle" }),
      onLeave: (left) => gsap.to(left, { opacity: 0, scale: 0.92, duration: DURATION.light, ease: "settle" }),
    });
  };
}
