// The motion engine: the shell's one gsap.matchMedia() context, and the names of
// DESIGN.md (Motion). No component calls GSAP with numbers of its own.
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Draggable } from "gsap/Draggable";
import { Flip } from "gsap/Flip";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { SplitText } from "gsap/SplitText";
import { CURVE, SNAP } from "./names";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase, Draggable, InertiaPlugin, Flip, SplitText);
  // The curves are eases under their names: "settle", "gather", "shears".
  for (const [name, curve] of Object.entries(CURVE)) CustomEase.create(name, curve);
  CustomEase.create("snap", SNAP);
}

export { Draggable, Flip, gsap, SplitText };
export * from "./names";

export const REDUCED = "(prefers-reduced-motion: reduce)";
export const FINE = "(hover: hover) and (pointer: fine)";

export type Conditions = { reduced: boolean; fine: boolean };

export const isReduced = () => window.matchMedia(REDUCED).matches;

let media: gsap.MatchMedia | undefined;

/**
 * Sets one effect up, with the reduced form it is to take, and sets it up again when
 * that changes. Returns what takes it down.
 */
export function motion(setup: (conditions: Conditions) => void | (() => void), scope?: Element) {
  media ??= gsap.matchMedia();
  let gone = false;
  media.add(
    { all: "all", reduced: REDUCED, fine: FINE },
    (context) => (gone ? undefined : setup(context.conditions as unknown as Conditions)),
    scope,
  );
  const context = media.contexts[media.contexts.length - 1];
  return () => {
    gone = true;
    context.revert();
  };
}
