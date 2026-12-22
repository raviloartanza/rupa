"use client";

// Nothing matches (PRD, FR-06): an empty hanger on the rail, still swinging from having
// been cleared, and the way back.

import { useEffect, useRef } from "react";
import { isReduced } from "../../motion";
import { swinging } from "../../motion/swing";
import { Hanger } from "../../rail/drawing";
import { Stitch } from "../stitch";

export function EmptyRail({ onClear }: { onClear: () => void }) {
  const hanger = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isReduced()) return;
    // The element, not the ref, which is emptied before this effect is taken down.
    const empty = hanger.current!;
    const swing = swinging((angle) => void (empty.style.rotate = `${angle}deg`));
    swing.push(150);
    return swing.stop;
  }, []);
  return (
    <div className="empty-rail">
      <div ref={hanger} className="empty-hanger" aria-hidden="true">
        <Hanger />
      </div>
      <p className="type-heading">Nothing on the rail fits that.</p>
      <button type="button" className="button" onClick={onClear}>
        Clear search and filters
        <Stitch />
      </button>
    </div>
  );
}
