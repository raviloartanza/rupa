"use client";

// A hanger with nothing on it, still swinging. It can be flicked along its rail by the
// pointer or a finger (loose-hanger.ts); under reduced motion it hangs still.

import { useEffect, useRef } from "react";
import { motion } from "../../motion";
import { Hanger } from "../../rail/drawing";
import { looseHanger } from "./loose-hanger";

export function EmptyHanger() {
  const slide = useRef<HTMLDivElement>(null);
  const hanger = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      motion(({ reduced }) => {
        if (reduced) return;
        // Its rail is as wide as the box around it.
        const loose = looseHanger(slide.current!, hanger.current!, slide.current!.closest<HTMLElement>("[data-rail]")!);
        loose.push(150);
        return loose.destroy;
      }),
    [],
  );
  return (
    <div ref={slide} className="loose" aria-hidden="true">
      <div className="loose-breath">
        <div ref={hanger} className="empty-hanger">
          <Hanger />
        </div>
      </div>
    </div>
  );
}
