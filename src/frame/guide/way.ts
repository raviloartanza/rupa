
// The frame's own way to a room (docs/ARCHITECTURE.md, The way to a room). The page is not
// scrolled through the rooms between: they have only estimated heights until they are drawn,
// and a page that moves through them trembles, a phone's above all. It goes there at once,
// under the picture it had, settles its heights unseen, and melts the new place in over that
// picture, which stays still under it: nothing is seen to move (guide.css). Where a browser has
// no view transitions, and on iOS, the place is there at once. The landing waits for no browser:
// one that does not carry its transition through is landed without it.
import { trace } from "../../meter";

/** The transition under way, so that only the latest one takes its marks away again. */
let latest = 0;

/** As long as a way is given to end by itself, before it is landed without its browser. */
const WAITS = 2000;
/** As many frames as a place reached at once is held: what a browser draws late above it moves it. */
const HELD = 30;
/** What tells that the visitor has taken the page. */
const TAKES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Takes the page to `target`, until the visitor takes it back; at once where asked to. */
export function go(target: Element, arrived?: () => void, atOnce = false): () => void {
  const root = document.documentElement;
  const mine = ++latest;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  /** How far the page still has to go, as things stand now. */
  const left = () => Math.min(target.getBoundingClientRect().top - margin, root.scrollHeight - innerHeight - scrollY);
  const rooms = [...document.querySelectorAll(".room, .found")];
  /** Whether any of a room is within `beyond` windows of the one in sight. */
  const within = (room: Element, beyond: number) => {
    const box = room.getBoundingClientRect();
    return box.bottom > -innerHeight * beyond && box.top < innerHeight * (1 + beyond);
  };

  /** Goes there, and draws what is around the place until the heights there are the true ones: a
      room takes its height when it is drawn, which moves the ones after it. Two windows each way
      take in what a browser draws by itself around the one in sight. */
  const land = () => {
    for (let turn = 0; turn < 8; turn++) {
      const off = left();
      if (Math.abs(off) >= 1) scrollBy({ top: off, behavior: "instant" });
      const fresh = rooms.filter((room) => !room.hasAttribute("data-drawn") && within(room, 2));
      for (const room of fresh) room.setAttribute("data-drawn", "");
      if (!fresh.length && Math.abs(off) < 1) break;
    }
  };
  /** The rooms out of sight are skipped again, two frames on, when their heights are remembered. */
  const rest = () =>
    requestAnimationFrame(() => requestAnimationFrame(() => rooms.filter((room) => !within(room, 0)).forEach((room) => room.removeAttribute("data-drawn"))));

  /** For `?trace`: how far the page is, and how far it still has to go. */
  const tell = (word: string) => trace(`${word} ${target.id}: at ${Math.round(scrollY)}, ${Math.round(left())} to go`);
  // iOS, where every browser is WebKit, is asked for no transition: on an iPhone the way inside a
  // theme's page did not move the page. Only iOS knows the property asked about.
  const calm = atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches || !document.startViewTransition || CSS.supports("-webkit-touch-callout", "none");
  tell(calm ? "at once to" : "melt to");
  setTimeout(tell, 1500, "later");
  if (calm || Math.abs(left()) < 1) {
    // A scroll the browser had set off, by an address for one, may give one more step after it
    // was overruled, and what is drawn late above the place pushes it on: the place is taken up
    // again on the next frames, until the visitor takes the page.
    const held = new AbortController();
    let frames = 0, again = 0;
    const leave = () => {
      cancelAnimationFrame(again);
      held.abort();
    };
    const settle = () => {
      if (mine !== latest) return held.abort();
      land();
      if (++frames < HELD) again = requestAnimationFrame(settle);
      else {
        held.abort();
        rest();
      }
    };
    for (const type of TAKES) {
      addEventListener(
        type,
        () => {
          leave();
          rest();
        },
        { capture: true, passive: true, signal: held.signal },
      );
    }
    settle();
    tell("landed");
    arrived?.();
    return leave;
  }

  const listening = new AbortController();
  let over = false, late = 0;
  const done = () => {
    if (over) return;
    over = true;
    clearTimeout(late);
    listening.abort();
    if (mine !== latest) return; // a later way is under way, and the marks are its own
    delete root.dataset.going;
    nav?.style.removeProperty("view-transition-name");
    // What was drawn above the place on the way has pushed it on, where a browser does not hold it.
    if (!skipped) land();
    rest();
    tell("landed");
    arrived?.();
  };

  const nav = document.querySelector<HTMLElement>(".guide-contents");
  nav?.style.removeProperty("view-transition-name");
  // The contents stay where they are while the page goes by under them, where they are in sight.
  if (nav && nav.getBoundingClientRect().bottom > 0 && nav.getBoundingClientRect().top < innerHeight) nav.style.viewTransitionName = "guide-contents";
  root.dataset.going = "";
  let skipped = false;
  // A browser that calls back only once the way has been given up has nothing left to move.
  const way = document.startViewTransition(() => {
    if (!over) land();
  });
  // What a browser draws late moves the page: taken up while the new picture is still unseen. A
  // way skipped before it began has nothing to take up.
  way.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => mine === latest && !skipped && "going" in root.dataset && land())), () => {});
  void way.finished.finally(done);
  /** Ends the way where it goes: what is under it is in its place already, and the visitor's
      own movement is not taken back. */
  const skip = () => {
    skipped = true;
    way.skipTransition();
  };
  // No callback, or no end: the page is taken there without them.
  late = window.setTimeout(() => {
    tell("given up on the way to");
    skip();
    if (mine === latest) land();
    done();
  }, WAITS);
  // While it runs, a press lands on the page as a whole. A finger's tap finds its control
  // once the way has ended; a mouse's click does not, and is handed on to it.
  addEventListener(
    "pointerdown",
    (press) => {
      if (press.pointerType !== "mouse") return;
      const hand = (click: MouseEvent) => {
        if (click.target !== root) return;
        document.elementFromPoint(click.clientX, click.clientY)?.closest<HTMLElement>("a, button, input, label, summary")?.click();
      };
      addEventListener("click", hand, { capture: true, once: true });
    },
    { capture: true, signal: listening.signal },
  );

  // A press, a wheel, or a touch in the middle of it is obeyed at once.
  for (const type of TAKES) {
    addEventListener(type, () => skip(), { capture: true, passive: true, signal: listening.signal });
  }
  return () => skip();
}
