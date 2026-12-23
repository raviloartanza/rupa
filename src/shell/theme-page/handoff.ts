// The canvas hands the preview that is playing to the theme's page, which keeps it on the
// screen until the theme is ready (docs/ARCHITECTURE.md, Flight). The element itself is
// moved, so that it plays on from where it was: call handPreview, then go to the page in
// the same task.
let waiting: { slug: string; video: HTMLVideoElement } | undefined;
let cameFromInside = false;

/** For whoever goes to a theme's page from inside the gallery, preview or not. */
export function markInside() {
  cameFromInside = true;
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
