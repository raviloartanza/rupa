import { useLayoutEffect, type RefObject } from "react";
import { watchHeight, watchSlides } from "../motion/slide";

/** Items of a bar whose words change slide to their new places (motion/slide.ts). */
export function useSlide(root: RefObject<HTMLElement | null>, items: string) {
  useLayoutEffect(() => {
    if (root.current) return watchSlides(root.current, items);
  }, [root, items]);
}

/** A sheet whose rows come and go runs to its new height (motion/slide.ts). */
export function useGrow(sheet: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (sheet.current) return watchHeight(sheet.current);
  }, [sheet]);
}
