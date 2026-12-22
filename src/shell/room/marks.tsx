"use client";

// The two marks of the fitting room (DESIGN.md, Effects): a tailor's cross in chalk beside
// what the visitor changed, brushed off on reset, and the cross stitch that closes a
// setting a theme does not let go.

import { useId, useState } from "react";

/** Drawn in two strokes when `shown`, and brushed off with a short smear when it goes. */
export function ChalkMark({ shown }: { shown: boolean }) {
  // It stays in the page while it is brushed off, and was never there if never shown.
  const [marked, setMarked] = useState(shown);
  if (shown && !marked) setMarked(true);
  if (!marked) return null;
  return (
    <span
      className="alter-mark"
      data-brushed={!shown || undefined}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === "brush-off") setMarked(false);
      }}
    >
      <svg viewBox="0 0 16 16" focusable="false">
        <path pathLength={1} d="M3 3.5 13 12.5" />
        <path pathLength={1} d="M12.5 3 3.5 13" />
      </svg>
    </span>
  );
}

/** A seam of crosses, sewn across the top of a locked setting. */
export function CrossStitch() {
  const id = useId();
  return (
    <svg className="cross-stitch" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="14" height="10" patternUnits="userSpaceOnUse">
          <path d="M2 2 9 8M9 2 2 8" />
        </pattern>
      </defs>
      <rect width="100%" height="10" fill={`url(#${id})`} />
    </svg>
  );
}

/** A tug on the seam: it answers a try at what is sewn shut. */
export function tug(element: Element | null) {
  if (!(element instanceof HTMLElement)) return;
  delete element.dataset.tug;
  void element.offsetWidth; // so that a second try tugs again
  element.dataset.tug = "";
}
