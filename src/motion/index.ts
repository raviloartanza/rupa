// The motion of the shell: GSAP with the names of DESIGN.md (Motion). No component calls
// GSAP with numbers of its own. Each curve is an ease under its name: "settle", "travel".
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { CURVE } from "./names";

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase, Flip);
  for (const [name, curve] of Object.entries(CURVE)) CustomEase.create(name, curve);
}

export { Flip, gsap };
export * from "./names";

/** True where the visitor asks for less motion (DESIGN.md, Reduced motion). */
export const isReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
