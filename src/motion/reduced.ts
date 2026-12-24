/** True where the visitor asks for less motion (DESIGN.md, Reduced motion). */
export const isReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
