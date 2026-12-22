"use client";

// A hanger with nothing on it, still swinging; a pointer passing over gives it a nudge.

import { useEffect, useRef } from "react";
import { isReduced } from "../../motion";
import { swinging } from "../../motion/swing";
import { Hanger } from "../../rail/drawing";

export function EmptyHanger() {
  const hanger = useRef<HTMLDivElement>(null);
  const nudge = useRef<(velocity: number) => void>(undefined);
  useEffect(() => {
    if (isReduced()) return;
    // The element, not the ref, which is emptied before this effect is taken down.
    const empty = hanger.current!;
    const swing = swinging((angle) => void (empty.style.rotate = `${angle}deg`));
    swing.push(150);
    nudge.current = swing.push;
    return () => {
      nudge.current = undefined;
      swing.stop();
    };
  }, []);
  return (
    <div ref={hanger} className="empty-hanger" aria-hidden="true" onPointerEnter={(event) => nudge.current?.(event.movementX < 0 ? 60 : -60)}>
      <Hanger />
    </div>
  );
}
