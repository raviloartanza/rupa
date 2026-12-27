// When the navbar is open (DESIGN.md, Navbar): on a laptop on arrival for 4 seconds, while the
// pointer, the focus, a menu, or the search holds it, and for 900 ms after they let go. Where
// open it would cover the canvas, on a tablet and a phone, it arrives small, and its sheet
// is closed by a tap beside it or a drag, not by a menu or the search that let go of it.

const ARRIVAL = 4000;
const AFTER = 900;

/** What can hold the navbar open. A drag overrules the first two, never the last two. */
export type Hold = "near" | "focus" | "menu" | "search";

export function createBreath(changed: (open: boolean) => void, small = false) {
  const held = new Set<Hold>();
  let open = true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const set = (next: boolean) => {
    if (next === open) return;
    open = next;
    changed(next);
  };
  const stay = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const shrinkIn = (milliseconds: number) => {
    stay();
    timer = setTimeout(() => {
      if (!held.size) set(false);
    }, milliseconds);
  };
  const kept = () => held.has("menu") || held.has("search");
  const shrink = () => {
    if (kept()) return;
    held.clear();
    stay();
    set(false);
  };

  if (small) set(false);
  else shrinkIn(ARRIVAL);

  return {
    hold(what: Hold, on: boolean) {
      if (held.has(what) === on) return;
      if (on) {
        held.add(what);
        stay();
        set(true);
      } else {
        held.delete(what);
        const stays = small && (what === "menu" || what === "search");
        if (open && !held.size && !stays) shrinkIn(AFTER);
      }
    },
    /** A tap, or the key "/". */
    open() {
      stay();
      set(true);
    },
    /** A tap outside the sheet, or Escape. */
    close: shrink,
    /** The canvas was dragged. */
    drag: shrink,
    /** The canvas moved for the first time, which closes the laptop's bar. */
    move() {
      if (!small && !held.size) shrink();
    },
    dispose: stay,
  };
}

export type Breath = ReturnType<typeof createBreath>;
