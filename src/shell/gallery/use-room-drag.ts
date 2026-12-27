// A hand that drags the room may begin on what lies over it (DESIGN.md, Footer): once it has
// moved as far as a drag does, the press is handed to the canvas, which takes the pointer for
// itself. A press that does not move is the link's own.
import { useEffect, type RefObject } from "react";

/** As far as the canvas lets a press wander before it is a drag (canvas/canvas.ts). */
const DRAG = 6;

export function useRoomDrag(over: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = over.current!;
    let from: PointerEvent | undefined;
    const down = (event: PointerEvent) => (from = event.isPrimary && !event.button ? event : undefined);
    const move = (event: PointerEvent) => {
      if (event.pointerId !== from?.pointerId || Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY) < DRAG) return;
      // Where there is no canvas, the browser scrolls the page under the hand by itself.
      const { pointerId, pointerType, clientX, clientY } = from;
      from = undefined;
      document.querySelector(".room canvas")?.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, clientX, clientY, isPrimary: true }));
    };
    const up = () => (from = undefined);
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, [over]);
}
