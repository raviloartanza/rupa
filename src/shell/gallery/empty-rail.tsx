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
    const swing = swinging((angle) => void (hanger.current!.style.rotate = `${angle}deg`));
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
