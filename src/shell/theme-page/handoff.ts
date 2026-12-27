// How a theme's page was come to, and the address of its frame.

let cameFromInside = false;

/** For whoever goes to a theme's page from inside the gallery. */
export function markInside() {
  cameFromInside = true;
}

/** True where the page was reached from the gallery, so that going back is going back. */
export const reachedFromInside = () => cameFromInside;

/**
 * The address of a theme's frame with a look, as it is kept. `settled`: come to from the
 * gallery, it stands at the end of its opening before it says that it has its words.
 */
export function frameAddress(slug: string, look: string | null, { settled = false, trace = false } = {}) {
  const query = [look, settled && "settled", trace && "trace"].filter(Boolean).join("&");
  return `/frame/${slug}${query ? `?${query}` : ""}`;
}
