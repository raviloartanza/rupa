// Rearranging (DESIGN.md, Effects), as clothes are moved: what stays on its rail slides
// along it, what goes to another rail is lifted off and hung there, what leaves drops off
// its clips, and what returns is hung up. Between rail and wall the row in sight is carried
// whole, in its order, and the rows below come off or go up row by row, each landing with
// the same swing as the carried row. No panel is stretched, and none is flown across the others. The panels are in their new places at
// once; a copy plays the taking off, so nothing waits for it.
import { CARRY, DURATION, gsap, LIFT, REARRANGE_EACH, STAGGER } from "../../motion";
import type { Arrangement } from "../storage";
import { fallsAt } from "./beats";

type Place = { left: number; top: number; width: number };
type Was = Place & { copy?: HTMLElement };

/** What moves of a panel: all but its stretch of the wall's rail, which stays where it is. */
const bodyOf = (item: HTMLElement) => item.querySelector<HTMLElement>(":scope > .breath")!;
/** How far under its top edge a panel hangs by its hook, as a share of its width (gallery.css). */
const HOOK = 0.06;

export function rearranger(gallery: HTMLElement, { push }: { push(item: Element, velocity: number): void }) {
  const layer = document.createElement("div");
  layer.className = "ghosts";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  // Before the panels in the page, so that what is taken away passes behind what stays.
  gallery.prepend(layer);

  let was: { arrangement: Arrangement; places: Map<HTMLElement, Was> } | undefined;

  /** Where a panel is in the gallery, wherever the page is scrolled. */
  const placeOf = (item: HTMLElement) => {
    const box = item.getBoundingClientRect();
    const origin = gallery.getBoundingClientRect();
    return { left: box.left - origin.left, top: box.top - origin.top, width: box.width };
  };
  const inWindow = (item: HTMLElement) => {
    const { left, right, top, bottom } = item.getBoundingClientRect();
    return right > 0 && left < window.innerWidth && bottom > 0 && top < window.innerHeight;
  };

  function clear() {
    for (const copy of layer.children) gsap.killTweensOf([copy, copy.querySelector(".hem")]);
    layer.replaceChildren();
  }

  /** A copy of a panel as it hangs, to be taken away. */
  function copyOf(item: HTMLElement, width: number) {
    const copy = document.createElement("div");
    copy.className = "hung";
    copy.dataset.slug = item.dataset.slug;
    copy.style.width = `${width}px`;
    for (const child of item.children) if (!child.classList.contains("rail-segment")) copy.append(child.cloneNode(true));
    for (const image of copy.querySelectorAll("img")) image.loading = "eager";
    return copy;
  }

  /** Puts a copy where its panel was, to be taken away; none if the panel was out of sight. */
  function left(old: Was) {
    const copy = old.copy;
    if (!copy) return;
    Object.assign(copy.style, { left: `${old.left}px`, top: `${old.top}px`, width: `${old.width}px` });
    layer.append(copy);
    return copy;
  }

  /** Lifted off, or dropped off its clips: gone from sight evenly, while it moves as things do. */
  function takeAway(old: Was, { delay, duration, fall }: { delay: number; duration: number; fall?: number }) {
    const copy = left(old);
    if (!copy) return;
    gsap.to(copy, { opacity: 0, duration, delay, ease: "none", onComplete: () => copy.remove() });
    if (fall === undefined) gsap.to(copy, { y: -LIFT, duration, delay, ease: "gather" });
    else gsap.to(copy.querySelector(".hem"), { y: 140, rotation: fall % 2 ? 9 : -7, duration, delay, ease: "gather" });
  }

  /** Let down onto its rail from above; its hanger swings as it takes the weight. */
  function hangUp(item: HTMLElement, turn: number, delay: number, duration: number) {
    const timing = { delay, duration, ease: "settle" };
    gsap.fromTo(item, { opacity: 0 }, { ...timing, opacity: 1, clearProps: "opacity", onStart: () => push(item, turn % 2 ? 36 : -36) });
    gsap.fromTo(bodyOf(item), { y: -LIFT }, { ...timing, y: 0, clearProps: "transform" });
  }

  /** A carried panel's weight comes onto its hook, and its hanger takes it. */
  const land = (item: HTMLElement, turn: number) => push(item, turn % 2 ? 30 : -30);

  /** A row below the carried one: let fall from just above, and landing as the carried one lands. */
  function fall(item: HTMLElement, turn: number, delay: number) {
    const body = bodyOf(item);
    gsap.fromTo(item, { opacity: 0 }, { opacity: 1, delay, duration: CARRY.hang - CARRY.hook, ease: "none", clearProps: "opacity" });
    gsap.fromTo(
      body,
      { y: -LIFT },
      { y: 0, delay, duration: CARRY.hang, ease: "gather", clearProps: "transform", onComplete: () => land(item, turn) },
    );
  }

  /** One panel from one rail to the other: unhooked, carried as it is, and hooked on. */
  function bear(item: HTMLElement, old: Place, now: Place, delay: number, turn: number) {
    // By its hook, which it also grows or shrinks around, as a whole.
    const x = old.left + old.width / 2 - (now.left + now.width / 2);
    const y = old.top + old.width * HOOK - (now.top + now.width * HOOK);
    const body = bodyOf(item);
    const { unhook, travel, hook } = CARRY;
    // Until its turn comes it hangs where it was; off its rail, it passes in front of the metal.
    gsap.set(body, { x, y, scale: old.width / now.width });
    item.dataset.carried = "";
    gsap
      .timeline({
        delay,
        onComplete: () => {
          delete item.dataset.carried;
          gsap.set(body, { clearProps: "transform" });
          land(item, turn);
        },
      })
      .to(body, { y: y - LIFT, duration: unhook, ease: "settle" }, 0)
      .to(body, { x: 0, scale: 1, duration: travel, ease: "shears" }, unhook / 2)
      .to(body, { y: -LIFT, duration: travel, ease: "shears" }, unhook)
      .to(body, { y: 0, duration: hook, ease: "gather" }, unhook / 2 + travel);
  }

  /** Between rail and wall. */
  function carry(places: Map<HTMLElement, Was>, items: HTMLElement[], arrangement: Arrangement) {
    const toWall = arrangement === "wall";
    const now = items.map((item) => ({ ...placeOf(item), seen: inWindow(item) }));
    // The wall's rows, of the wall that is being hung or of the one being taken down.
    const rows = (tops: number[]) => [...new Set(tops.map(Math.round))].sort((a, b) => a - b);
    const wall = rows(toWall ? now.map((place) => place.top) : [...places.values()].map((place) => place.top));
    const rowOf = (top: number) => wall.indexOf(Math.round(top));

    // The row in sight goes whole, in its order, so that nothing crosses anything.
    const carried = items.filter((item, i) => {
      const old = places.get(item);
      return old?.copy && now[i].seen && rowOf(toWall ? now[i].top : old.top) === 0;
    });
    carried.forEach((item, turn) => {
      // Gathering in, the leftmost sets off first; spreading out, the rightmost.
      const order = toWall ? turn : carried.length - 1 - turn;
      bear(item, places.get(item)!, now[items.indexOf(item)], (toWall ? 0 : CARRY.after) + order * CARRY.each, turn);
    });

    const taken = [...places].filter(([item, old]) => old.copy && !carried.includes(item));
    const staying = new Set(items);
    const lowest = toWall ? 0 : Math.max(...taken.map(([, old]) => rowOf(old.top)), 0);
    taken.forEach(([item, old], i) => {
      const delay = toWall ? i * CARRY.each : Math.max(lowest - rowOf(old.top), 0) * CARRY.rowOff;
      takeAway(old, { delay, duration: CARRY.off, fall: staying.has(item) ? undefined : i });
    });

    // What goes up now, row under row beneath the one carried to the wall.
    const columns = Math.max(now.filter((place) => Math.round(place.top) === wall[0]).length, 1);
    const hung = items
      .map((item, i) => ({ item, i, below: toWall ? Math.max(rowOf(now[i].top) - 1, 0) : 0 }))
      .filter(({ item, i }) => !carried.includes(item) && now[i].seen);
    const deepest = Math.max(...hung.map((one) => one.below), 0);
    hung.forEach(({ item, i, below }, turn) => {
      const along = toWall ? i % columns : turn;
      // Never so late that it is still on its way when the scene's time is up.
      fall(item, turn, Math.min(fallsAt(below, along, deepest, columns), DURATION.scene - CARRY.hang));
    });
  }

  return {
    /** Before the list changes: where every panel is, and what those in sight look like. */
    capture(items: HTMLElement[], arrangement: Arrangement) {
      clear();
      was = {
        arrangement,
        places: new Map(
          items.map((item) => {
            const place = placeOf(item);
            return [item, { ...place, copy: inWindow(item) ? copyOf(item, place.width) : undefined }];
          }),
        ),
      };
    },

    /** Drops what was captured; true if there was any. */
    forget() {
      const had = !!was;
      was = undefined;
      return had;
    },

    /** After the list changed. */
    hang(items: HTMLElement[], arrangement: Arrangement) {
      const before = was;
      was = undefined;
      if (!before) return;
      // Whatever was still on its way is put where it belongs first.
      for (const item of gallery.querySelectorAll<HTMLElement>(".track > .hung")) {
        const body = bodyOf(item);
        gsap.killTweensOf([item, body]);
        gsap.set([item, body], { clearProps: "transform,opacity" });
        delete item.dataset.carried;
      }
      if (before.arrangement !== arrangement) return carry(before.places, items, arrangement);

      const each = Math.min(REARRANGE_EACH, STAGGER.most / Math.max(items.length - 1, 1));
      // Every panel is measured before any is moved, so that the page is laid out once.
      const places = items.map((item) => ({ ...placeOf(item), seen: inWindow(item) }));
      let hung = 0;
      items.forEach((item, i) => {
        const old = before.places.get(item);
        const now = places[i];
        // The same rail: the same row.
        if (old && Math.abs(old.top - now.top) < 8) {
          const by = Math.min(Math.max(old.left - now.left, -window.innerWidth), window.innerWidth);
          if (Math.abs(by) < 1) return;
          gsap.fromTo(item, { x: by }, { x: 0, duration: DURATION.sheet, ease: "settle", delay: i * each, clearProps: "transform" });
          push(item, Math.sign(by) * 30);
          return;
        }
        // Off one rail and onto another: taken off first, then hung, both inside the sheet's time.
        if (old) takeAway(old, { delay: i * each, duration: DURATION.sheet * 0.4 });
        if (!now.seen) return;
        const turn = hung++;
        hangUp(item, turn, DURATION.sheet * 0.35 + turn * each, DURATION.sheet * 0.65);
      });
      const staying = new Set(items);
      [...before.places]
        .filter(([item]) => !staying.has(item))
        .forEach(([, old], i) => takeAway(old, { delay: i * each, duration: DURATION.sheet * 0.6, fall: i }));
    },

    destroy() {
      clear();
      layer.remove();
    },
  };
}
