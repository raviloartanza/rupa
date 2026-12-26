// How a theme's page was come to, and the crossing from the flat page into it and back. No
// preview goes along: between a panel and the living page the theme's ground is the one thing
// (DESIGN.md, Into the theme).
import { pressThrough } from "../../press";

let cameFromInside = false;
let pressed = false;

/** For whoever goes to a theme's page from inside the gallery. */
export function markInside() {
  cameFromInside = true;
  pressed = true;
}

/** True where the page was reached from the gallery, so that going back is going back. */
export const reachedFromInside = () => cameFromInside;

/** True for a page that a press in the gallery led to, and not the browser's own ways. */
export const reachedByPress = () => pressed;
/** The page that the press led to has come. */
export const spendPress = () => {
  pressed = false;
};

let landed: (() => void) | undefined;
/** The page a crossing goes to says that it stands, so that the movement may be drawn. */
export const arrived = () => {
  landed?.();
  landed = undefined;
};

/** As long as the next page is waited for; after that the crossing is a cut. */
const WAITS = 1000;

/**
 * A crossing from the gallery to a theme's page, or back, as one movement: what stands on
 * the screen gives way to what comes, and `from`, a panel of the grid, grows into the theme.
 * Where the browser cannot, and for a visitor who asks for less motion, it comes at once.
 */
export function cross(go: () => void, from?: HTMLElement | null) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
  const root = document.documentElement;
  // The name of the theme's stage (theme-page.css).
  if (from) from.style.viewTransitionName = "theme-stage";
  root.dataset.crossing = from ? "into" : "out";
  const crossing = document.startViewTransition(
    () =>
      new Promise<void>((done) => {
        landed = done;
        go();
        window.setTimeout(done, WAITS);
      }),
  );
  pressThrough(crossing);
  void crossing.finished.finally(() => {
    delete root.dataset.crossing;
    if (from) from.style.viewTransitionName = "";
  });
}
