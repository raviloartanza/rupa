"use client";

// The breathing of the dock (DESIGN.md, Effects): the capsule behind its contents is three
// pieces, two round ends and a middle, so that it can grow and shrink by transforms alone
// and its ends stay round. Hidden, the three lie on the round button in the lower right.
// The transitions are CSS's, which turn round from wherever they are.
import { useLayoutEffect, useRef } from "react";

const BUTTON = 44;

/** `served`: the dock stood open before the script ran, so it has no drop to grow from.
    `ready`: it has its shape for this window, and can be measured. */
export function useCapsule(hidden: boolean, served: boolean, ready: boolean) {
  const dock = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = dock.current;
    if (!element || !ready) return;
    const [start, middle, end] = element.querySelectorAll<HTMLElement>(".capsule i");

    const place = (state: "open" | "button" | "seed") => {
      const { width, height, left, bottom } = element.getBoundingClientRect();
      const round = `${height}px`;
      for (const cap of [start, end]) cap.style.width = round;
      for (const piece of [start, middle, end]) piece.style.height = round;
      if (state === "open") {
        start.style.transform = "translate(0px, 0px)";
        // A pixel under each end, so that no seam shows between them.
        middle.style.transform = `translate(${height / 2 - 1}px, 0px) scale(${Math.max(0, width - height + 2)}, 1)`;
        end.style.transform = `translate(${width - height}px, 0px)`;
        return;
      }
      // Onto the button, as far from the corner as the dock is from the lower edge; or a
      // drop in the middle of the dock, which the first opening grows from.
      const x = state === "button" ? window.innerWidth - (window.innerHeight - bottom) - BUTTON - left : width / 2 - BUTTON / 2;
      const y = height - BUTTON;
      const small = `scale(${BUTTON / height})`;
      start.style.transform = end.style.transform = `translate(${x}px, ${y}px) ${small}`;
      middle.style.transform = `translate(${x + BUTTON / 2}px, ${y}px) scale(0, ${BUTTON / height})`;
    };

    const settle = () => place(hidden ? "button" : "open");
    let frame = 0;
    if (element.dataset.placed === undefined) {
      place(served ? "open" : "seed");
      frame = requestAnimationFrame(() => {
        element.dataset.placed = "";
        settle();
      });
    } else settle();
    // The observer reports once as it starts, which is left to what is above.
    let first = true;
    const watch = new ResizeObserver(() => {
      if (first) first = false;
      else settle();
    });
    watch.observe(element);
    window.addEventListener("resize", settle);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", settle);
    };
  }, [hidden, served, ready]);

  return dock;
}
