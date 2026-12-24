// The canvas hands the preview that is playing to the theme's page, which keeps it on the
// screen until the theme is ready (docs/ARCHITECTURE.md, Flight). The element itself is
// moved, so that it plays on from where it was: call handPreview, then go to the page in
// the same task.
import { pressThrough } from "../../motion/press";

let waiting: { slug: string; video: HTMLVideoElement } | undefined;
let cameFromInside = false;
let pressed = false;

/** For whoever goes to a theme's page from inside the gallery, preview or not. */
export function markInside() {
  cameFromInside = true;
  pressed = true;
}

export function handPreview(slug: string, video: HTMLVideoElement) {
  waiting = { slug, video };
  markInside();
}

/** The preview handed to this theme's page, until the page is done with it. */
export const takePreview = (slug: string): HTMLVideoElement | undefined => (waiting?.slug === slug ? waiting.video : undefined);

export function releasePreview(slug: string) {
  if (waiting?.slug === slug) waiting = undefined;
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
