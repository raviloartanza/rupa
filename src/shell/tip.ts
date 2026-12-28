import type { MouseEvent } from "react";

/**
 * A pressed control's name has been read (DESIGN.md, Tooltip): it stays away until the pointer
 * has left and come again, or it would lie over the page while the hand rests. A key's press is
 * not counted. Put on what holds the controls, as their `onClick`.
 */
export function dropTip(event: MouseEvent) {
  const tip = event.detail && (event.target as Element).closest("[data-tip]");
  if (!tip) return;
  tip.setAttribute("data-told", "");
  tip.addEventListener("pointerleave", () => tip.removeAttribute("data-told"), { once: true });
}
