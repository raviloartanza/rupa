
// The frame's own way to a room (docs/ARCHITECTURE.md, The way to a room). The page is not
// scrolled through the rooms between: they have only estimated heights until they are drawn,
// and a page that moves through them trembles, a phone's above all. It goes there at once,
// under the picture it had, settles its heights unseen, and brings the new place over that
// picture, which stays still under it: the new one arrives from a short step in the direction of
// travel, by translate and opacity alone (guide.css). Where a browser has no view transitions,
// the place is there at once and comes to rest from the same step away.

/** The transition under way, so that only the latest one takes its marks away again. */
let latest = 0;

/** A custom property's time in milliseconds, whichever unit a build has written it in. */
const time = (name: string) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
};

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

  const calm = atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const distance = left();
  if (calm || Math.abs(distance) < 1) {
    // A scroll the browser had set off, by an address for one, may give one more step after it
    // was overruled: the place is taken up again on the next few frames.
    let frames = 0, again = 0;
    const settle = () => {
      land();
      if (++frames < 4) again = requestAnimationFrame(settle);
      else rest();
    };
    settle();
    arrived?.();
    return () => cancelAnimationFrame(again);
  }

  const listening = new AbortController();
  /** Ends the way where it goes: what is under it is in its place already. */
  let skip: () => void;
  const done = () => {
    listening.abort();
    if (mine !== latest) return; // a later way is under way, and the marks are its own
    delete root.dataset.going;
    nav?.style.removeProperty("view-transition-name");
    rest();
    arrived?.();
  };

  const nav = document.querySelector<HTMLElement>(".guide-contents");
  nav?.style.removeProperty("view-transition-name");
  if (document.startViewTransition) {
    // The contents stay where they are while the page goes by under them, where they are in sight.
    if (nav && nav.getBoundingClientRect().bottom > 0 && nav.getBoundingClientRect().top < innerHeight) nav.style.viewTransitionName = "guide-contents";
    root.dataset.going = distance > 0 ? "down" : "up";
    const way = document.startViewTransition(land);
    // What a browser draws late moves the page: taken up while the new picture is still unseen. A
    // way skipped before it began has nothing to take up.
    way.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => mine === latest && root.dataset.going && land())), () => {});
    void way.finished.finally(done);
    skip = () => way.skipTransition();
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
  } else {
    // There is no old picture to hold, and a page faded out would be a dark moment: the new
    // place is shown in full, and only moves.
    const style = getComputedStyle(root);
    const tempo = parseFloat(style.getPropertyValue("--tempo")) || 1;
    const long = Math.min(1200 * tempo, Math.max(900 * tempo, time("--duration-move") * 1.5)); // as guide.css
    land();
    const into = target.animate({ translate: [`0 ${distance > 0 ? 16 : -16}px`, "0 0"] }, { duration: long, easing: style.getPropertyValue("--ease-out").trim() || "ease-out" });
    into.onfinish = done;
    skip = () => {
      into.cancel();
      done();
    };
  }

  // A press, a wheel, or a touch in the middle of it is obeyed at once.
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"] as const) {
    addEventListener(type, () => skip(), { capture: true, passive: true, signal: listening.signal });
  }
  return () => skip();
}
