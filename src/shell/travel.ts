// The way between the rail and a fitting room, and from one room to the next
// (docs/ARCHITECTURE.md, Page transition): the browser's View Transitions carry the
// picture from the page left to the page reached. A browser without them changes pages
// without the travel.

/** Off the rail into a room, back onto the rail, or on to the theme beside. */
export type Way = "lift" | "hang" | "next" | "previous";

/** How long the old page is held for the new one before it is shown as it is. */
const PATIENCE = 1500;
const LEFT = "rupa.left";

let arrive: (() => void) | undefined;
let journey: Promise<void> | undefined;

/** The page reached says it is drawn. */
export function arrived() {
  arrive?.();
  arrive = undefined;
}

/** Settles once the travel under way is over; at once when there is none. */
export const travelled = () => journey ?? Promise.resolve();

export function travel(way: Way, go: () => void) {
  const root = document.documentElement;
  if (!document.startViewTransition) return go();
  root.dataset.travel = way;
  const transition = document.startViewTransition(async () => {
    const there = new Promise<void>((resolve) => {
      arrive = resolve;
      setTimeout(resolve, PATIENCE);
    });
    go();
    await there;
  });
  const done = transition.finished
    .catch(() => {})
    .then(() => {
      if (journey !== done) return;
      journey = undefined;
      delete root.dataset.travel;
    });
  journey = done;
}

// ---- where the visitor was on the rail ------------------------------------------------

/** The theme whose room the visitor is coming back from, for the rail to hang it up. */
let from: string | undefined;

export const visit = (slug: string) => void (from = slug);
export const returningFrom = () => from;
export const returned = () => void (from = undefined);

export type Place = { search: string; top: number };

/** Kept as the gallery is left, so that the way back leads to the same place. */
export function leave() {
  try {
    sessionStorage.setItem(LEFT, JSON.stringify({ search: window.location.search, top: Math.round(window.scrollY) }));
  } catch {
    // Without storage the way back leads to the rail as it first hangs.
  }
}

/** What was kept. Storage is as untrusted as an address: the gallery parses the search again. */
export function placeLeft(): Place {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(LEFT) ?? "");
    if (typeof kept === "object" && kept !== null) {
      const { search, top } = kept as Record<string, unknown>;
      return {
        search: typeof search === "string" ? search : "",
        top: typeof top === "number" && Number.isFinite(top) && top > 0 ? top : 0,
      };
    }
  } catch {
    // Nothing kept.
  }
  return { search: "", top: 0 };
}
