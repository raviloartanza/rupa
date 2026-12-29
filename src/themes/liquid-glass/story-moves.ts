// What moves in Rill's story, which no prompt carries. The scroll drives it and is never taken over:
// the string draws apart as it comes into view, the words give way line by line, and the bar marks
// where the reader is. A drop on the string is moved or thrown by its cover, or by the arrow keys
// and Delete; a press plays it. It tells the player the new order ("rill:order") and hears it from
// the player when the song changes ("rill:queue").
import { move } from "../../frame/move.js";
import { clamp, soft } from "./motion.js";

/** How far the drops of the string are drawn apart, from one body (0) to each by itself (1), for the
    string's middle at `middle` pixels down a window `high` pixels high. */
export const drawnApart = (middle: number, high: number) => soft(clamp((high * 0.95 - middle) / (high * 0.3)));

/** Which of `count` lines is up, `top` pixels scrolled past the start of a screen `long` pixels long
    in a window `high` pixels high. */
export const lineAt = (top: number, long: number, high: number, count: number) => Math.min(count - 1, Math.floor(clamp(-top / Math.max(1, long - high)) * count));

/** Where a drop let go at `at` along the string goes, among the others' middles: how many of them
    it has passed. */
export const placeAmong = (at: number, others: number[]) => others.filter((middle) => middle < at).length;

const THROWN = 110; // pixels off the string, past which a drop is thrown
const STILL = 4; // pixels a hand may shake in a press that moves nothing

export function story(signal: AbortSignal) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const string = find("[data-string]"), inside = find(".inside"), verse = find(".lines"), said = find("[data-said]"), mend = find<HTMLButtonElement>("[data-mend]");
  const lines = [...verse.children] as HTMLElement[];
  const thrown: HTMLElement[] = [];
  /** The drops of the songs to come: not one that is flying off, nor the copy move() fades where one stood. */
  const beads = () => ([...string.children] as HTMLElement[]).filter((bead) => !bead.hidden && bead.dataset.out === undefined && bead.dataset.gone === undefined);
  // The bar's own places: a sample of a bar further down keeps what it says.
  const places = [...document.querySelectorAll<HTMLAnchorElement>(".bar .place")];
  /** Whether the string runs across the window rather than down it. */
  const across = () => getComputedStyle(string).gridAutoFlow === "column";
  const middle = (element: Element) => {
    const box = element.getBoundingClientRect();
    return across() ? box.left + box.width / 2 : box.top + box.height / 2;
  };
  verse.dataset.run = "";

  let frame = 0;
  const lay = () => {
    frame = 0;
    // Everything is read before anything is written, so that the page is laid out once.
    const box = string.getBoundingClientRect(), stage = inside.getBoundingClientRect();
    // The last section whose head has passed the middle of the window is where the reader is.
    const here = places.findLast((place) => place.hash !== "#top" && find(place.getAttribute("href")!).getBoundingClientRect().top < innerHeight / 2) ?? places[0];
    const apart = calm.matches ? 1 : drawnApart(box.top + box.height / 2, innerHeight);
    const at = lineAt(stage.top, stage.height, innerHeight, lines.length);
    string.style.setProperty("--apart", apart.toFixed(3));
    // Close together they run into one another; apart, each is itself.
    const all = beads();
    all.forEach((bead, i) => {
      bead.dataset.melt = String(Math.round(130 - 112 * apart));
      bead.style.setProperty("--from", String((all.length - 1) / 2 - i));
    });
    lines.forEach((line, i) => {
      line.toggleAttribute("data-on", i === at);
      line.toggleAttribute("data-past", i < at);
    });
    if (here.getAttribute("aria-current") !== "page")
      for (const place of places) {
        if (place === here) place.setAttribute("aria-current", "page");
        else place.removeAttribute("aria-current");
      }
  };
  const ask = () => void (frame ||= requestAnimationFrame(lay));
  addEventListener("scroll", ask, { passive: true, signal });
  addEventListener("resize", ask, { passive: true, signal });
  lay();

  /** The queue of the player follows the string. */
  const order = () => string.dispatchEvent(new CustomEvent("rill:order", { bubbles: true, detail: beads().map((bead) => Number(bead.dataset.song)) }));
  const named = (bead: HTMLElement) => bead.querySelector("b")!.textContent;

  // It flies off shrinking to nothing, and only then leaves the row, so that the others close up.
  const toss = (bead: HTMLElement, dx: number, dy: number) => {
    bead.dataset.out = "";
    thrown.push(bead);
    mend.hidden = false;
    said.textContent = `${named(bead)} thrown aside.`;
    order();
    const gone = (flight?: Animation) => {
      // Brought back while it flew.
      if (bead.dataset.out === undefined) return flight?.cancel();
      move(() => {
        flight?.cancel();
        delete bead.dataset.out;
        bead.style.translate = bead.style.scale = "";
        bead.hidden = true;
      });
      ask();
    };
    if (calm.matches) return gone();
    const flight = bead.animate({ translate: [`${dx}px ${dy}px`, `${dx * 3}px ${dy * 3}px`], opacity: [1, 0], scale: [1, 0.05] }, { duration: 520, easing: "cubic-bezier(.3,.1,.6,1)", fill: "forwards" });
    flight.finished.then(gone);
  };

  const put = (bead: HTMLElement, place: number) => {
    const others = beads().filter((other) => other !== bead);
    move(() => {
      bead.style.translate = bead.style.scale = "";
      string.insertBefore(bead, others[place] ?? null);
    });
    said.textContent = `${named(bead)} is number ${place + 1}.`;
    order();
  };

  let grip: { id: number; bead: HTMLElement; x: number; y: number } | undefined;
  /** A drag ends in a click on its handle, which is not a press to play. */
  let dragged = false;
  string.addEventListener(
    "click",
    (event) => {
      if (dragged) event.stopPropagation();
      dragged = false;
    },
    { capture: true, signal },
  );
  string.addEventListener(
    "pointerdown",
    (event) => {
      const handle = (event.target as Element).closest<HTMLElement>(".handle");
      if (!handle || event.button) return;
      dragged = false;
      grip = { id: event.pointerId, bead: handle.closest("li")!, x: event.clientX, y: event.clientY };
      handle.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  string.addEventListener(
    "pointermove",
    (event) => {
      if (grip?.id !== event.pointerId) return;
      const dx = event.clientX - grip.x, dy = event.clientY - grip.y;
      if (!dragged && Math.hypot(dx, dy) < STILL) return;
      dragged = true;
      // The words of a drop held would lie on its neighbour's.
      grip.bead.dataset.held = "";
      grip.bead.style.translate = `${dx}px ${dy}px`;
      grip.bead.style.scale = "1.06 0.95";
      grip.bead.dataset.melt = "90";
    },
    { signal },
  );
  const release = (event: PointerEvent) => {
    if (grip?.id !== event.pointerId) return;
    const { bead } = grip, dx = event.clientX - grip.x, dy = event.clientY - grip.y;
    grip = undefined;
    delete bead.dataset.held;
    if (!dragged) return;
    if (Math.abs(across() ? dy : dx) > THROWN && event.type === "pointerup") return toss(bead, dx, dy);
    const others = beads().filter((other) => other !== bead);
    put(bead, placeAmong(middle(bead), others.map(middle)));
  };
  string.addEventListener("pointerup", release, { signal });
  string.addEventListener("pointercancel", release, { signal });

  string.addEventListener(
    "keydown",
    (event) => {
      const handle = (event.target as Element).closest<HTMLElement>(".handle");
      const bead = handle?.closest("li"), at = bead ? beads().indexOf(bead) : -1;
      if (!bead || at < 0) return;
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (step) put(bead, clamp(at + step, 0, beads().length - 1));
      else if (event.key === "Delete" || event.key === "Backspace") toss(bead, 0, 80);
      else return;
      event.preventDefault();
      // The keyboard stays on the drop moved, or goes to the one that takes its place.
      const rest = beads();
      (step ? handle! : rest[Math.min(at, rest.length - 1)]?.querySelector<HTMLElement>(".handle") ?? mend).focus({ preventScroll: true });
    },
    { signal },
  );
  mend.addEventListener(
    "click",
    () => {
      const bead = thrown.pop();
      if (!bead) return;
      move(() => {
        delete bead.dataset.out;
        for (const flight of bead.getAnimations()) flight.cancel();
        bead.style.translate = bead.style.scale = "";
        string.append(bead);
        bead.hidden = false;
      });
      mend.hidden = thrown.length === 0;
      said.textContent = `${named(bead)} is back, last.`;
      order();
      ask();
    },
    { signal },
  );

  // The player changed the song: the drops take the new order.
  document.addEventListener(
    "rill:queue",
    (event) => {
      const songs = (event as CustomEvent<number[]>).detail;
      move(() => {
        for (const bead of string.querySelectorAll<HTMLElement>("li:not([data-gone])")) bead.hidden = !songs.includes(Number(bead.dataset.song));
        for (const song of songs) string.append(string.querySelector(`li[data-song="${song}"]:not([data-gone])`)!);
      });
      ask();
    },
    { signal },
  );

  const field = find<HTMLInputElement>("[data-shelf-find]"), none = find("[data-none]"), shelf = find("[data-shelf]");
  const sift = () => {
    const sought = field.value.trim().toLowerCase();
    move(() => {
      let shown = 0;
      for (const record of shelf.children as HTMLCollectionOf<HTMLElement>) {
        record.hidden = !record.textContent!.toLowerCase().includes(sought);
        shown += record.hidden ? 0 : 1;
      }
      none.hidden = shown > 0;
    });
  };
  field.addEventListener("input", sift, { signal });
  find("[data-shelf-all]").addEventListener(
    "click",
    () => {
      field.value = "";
      sift();
      field.focus();
    },
    { signal },
  );
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
}
