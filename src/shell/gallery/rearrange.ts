// Rearranging (DESIGN.md, Effects), as clothes are moved: what stays on its rail slides
// along it, what goes to another rail is lifted off and hung there, what leaves drops off
// its clips, and what returns is hung up. No panel is stretched, and none is flown across
// the others. The panels are in their new places at once; a copy plays the taking off, so
// nothing waits for it.
import { DURATION, gsap, LIFT, REARRANGE_EACH, STAGGER } from "../../motion";
import type { Arrangement } from "../storage";

type Was = { left: number; top: number; width: number; copy?: HTMLElement };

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
        gsap.killTweensOf(item);
        gsap.set(item, { clearProps: "transform,opacity" });
      }
      const each = Math.min(REARRANGE_EACH, STAGGER.most / Math.max(items.length - 1, 1));
      const takeAway = (old: Was, i: number, fall: boolean) => {
        const copy = old.copy;
        if (!copy) return;
        Object.assign(copy.style, { left: `${old.left}px`, top: `${old.top}px` });
        layer.append(copy);
        const delay = i * each;
        const duration = fall ? DURATION.sheet * 0.6 : DURATION.sheet * 0.4;
        // Gone from sight evenly, while it moves as things do: slowly, then fast.
        gsap.to(copy, { opacity: 0, duration, delay, ease: "none", onComplete: () => copy.remove() });
        // What leaves the gallery drops off its clips; what only changes rails is lifted, hanger and all.
        if (fall) gsap.to(copy.querySelector(".hem"), { y: 140, rotation: i % 2 ? 9 : -7, duration, delay, ease: "gather" });
        else gsap.to(copy, { y: -LIFT, duration, delay, ease: "gather" });
      };

      // Every panel is measured before any is moved, so that the page is laid out once.
      const places = items.map((item) => ({ ...placeOf(item), seen: inWindow(item) }));
      let hung = 0;
      items.forEach((item, i) => {
        const old = before.places.get(item);
        const now = places[i];
        // The same rail: the same arrangement, and the same row of it.
        if (old && before.arrangement === arrangement && Math.abs(old.top - now.top) < 8) {
          const by = Math.min(Math.max(old.left - now.left, -window.innerWidth), window.innerWidth);
          if (Math.abs(by) < 1) return;
          gsap.fromTo(item, { x: by }, { x: 0, duration: DURATION.sheet, ease: "settle", delay: i * each, clearProps: "transform" });
          push(item, Math.sign(by) * 30);
          return;
        }
        if (old) takeAway(old, i, false);
        if (!now.seen) return;
        const turn = hung++;
        gsap.fromTo(
          item,
          { opacity: 0, y: -LIFT },
          {
            opacity: 1,
            y: 0,
            // Taken off first, then hung: both inside the sheet's time.
            delay: DURATION.sheet * 0.35 + turn * each,
            duration: DURATION.sheet * 0.65,
            ease: "settle",
            clearProps: "opacity,transform",
            onStart: () => push(item, turn % 2 ? 36 : -36),
          },
        );
      });
      const staying = new Set(items);
      [...before.places].filter(([item]) => !staying.has(item)).forEach(([, old], i) => takeAway(old, i, true));
    },

    destroy() {
      clear();
      layer.remove();
    },
  };
}
