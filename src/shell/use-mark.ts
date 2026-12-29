import { useLayoutEffect, type RefObject } from "react";
import { layMark, type Travel } from "../motion/mark";

/** The mark of a group's choice, which travels to the new one. `chosen` selects it. */
export function useMark(group: RefObject<HTMLElement | null>, chosen: string, travel?: Travel) {
  useLayoutEffect(() => {
    if (group.current) layMark(group.current, chosen, travel);
  });
  // A group that comes into sight, as in a menu that opens, has its mark laid where it is.
  useLayoutEffect(() => {
    const element = group.current;
    if (!element) return;
    const watch = new ResizeObserver(() => layMark(element, chosen));
    watch.observe(element);
    return () => watch.disconnect();
  }, [group, chosen]);
}
