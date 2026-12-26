"use client";

// The breathing of the dock (DESIGN.md, Effects): its ground is one box behind its contents,
// which grows and shrinks. Hidden, it lies on the round button in the lower right. It holds
// nothing and lies out of the page's flow, so that only it is laid out on the way. The
// transitions are CSS's, which turn round from wherever they are.
import { useLayoutEffect, useRef } from "react";

const BUTTON = 44;

/** `served`: the dock stood open before the script ran, so it has no drop to grow from.
    `ready`: it has its shape for this window, and can be measured. */
export function useCapsule(hidden: boolean, served: boolean, ready: boolean) {
  const dock = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = dock.current;
    if (!element || !ready) return;
    const ground = element.querySelector<HTMLElement>(".capsule")!;

    const place = (state: "open" | "button" | "seed") => {
      const { width, height, left, bottom } = element.getBoundingClientRect();
      // Open, it covers the dock. Small, it lies on the button, as far from the corner as
      // the dock is from the lower edge; or it is a drop in the middle of the dock, which
      // the first opening grows from.
      const [x, y, wide, high] =
        state === "open"
          ? [0, 0, width, height]
          : [state === "button" ? window.innerWidth - (window.innerHeight - bottom) - BUTTON - left : width / 2 - BUTTON / 2, height - BUTTON, BUTTON, BUTTON];
      Object.assign(ground.style, { translate: `${x}px ${y}px`, width: `${wide}px`, height: `${high}px` });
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
