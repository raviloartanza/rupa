// How a theme's page was come to, and the address of its frame.
import type { Page } from "../../engine/pages";

let cameFromInside = false;

/** For whoever goes to a theme's page from inside the gallery. */
export function markInside() {
  cameFromInside = true;
}

/** True where the page was reached from the gallery, so that going back is going back. */
export const reachedFromInside = () => cameFromInside;

/** The address of a theme's frame with a look, as it is kept, at one of its pages. */
export function frameAddress(slug: string, look: string | null, { trace = false, page = "landing" as Page } = {}) {
  const query = [look, trace && "trace"].filter(Boolean).join("&");
  return `/frame/${slug}${page === "landing" ? "" : `/${page}`}${query ? `?${query}` : ""}`;
}
