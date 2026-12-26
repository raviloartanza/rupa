"use client";

// The dock's one body (DESIGN.md, Theme page): its ground takes the shape of what it holds,
// the open dock or the closed capsule, from its lower edge up, and its contents are let in as
// there is room for them, as in the navbar (motion/body.ts).
import { useLayoutEffect, useRef } from "react";
import { createBody, roomFor, type Aim, type Now } from "../../motion/body";
import { isReduced } from "../../motion/reduced";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const px = (value: number) => `${value}px`;

const parts = (dock: HTMLElement) => ({
  ground: dock.querySelector<HTMLElement>(".capsule")!,
  row: dock.querySelector<HTMLElement>(".dock-row")!,
  small: dock.querySelector<HTMLElement>(".show")!,
});

/** What the body is to become: around the open row, or the capsule. */
function aimOf(dock: HTMLElement, hidden: boolean): Aim {
  const { row, small } = parts(dock);
  const form = hidden ? small : row;
  return { open: !hidden, width: form.offsetWidth, height: form.offsetHeight };
}

function draw(dock: HTMLElement, now: Now, moving: boolean) {
  const { ground, row, small } = parts(dock);
  const radius = Math.min(30, now.height / 2);
  Object.assign(ground.style, { width: px(now.width), height: px(now.height), borderRadius: px(radius) });
  dock.toggleAttribute("data-moving", moving);

  const whole = !moving && now.open === 1;
  const form = row.getBoundingClientRect();
  const side = (form.width - now.width) / 2;
  // Open and at rest nothing is cut: names that stand over the icons are seen.
  row.style.clipPath = whole ? "" : `inset(${px(form.height - now.height)} ${px(side)} 0px ${px(side)} round ${px(radius)})`;
  // Hidden only at rest: a thing on its way keeps the keyboard's place.
  row.style.visibility = !moving && now.open === 0 ? "hidden" : "visible";

  const fade = clamp((now.open - 0.1) / 0.6);
  for (const item of row.querySelectorAll<HTMLElement>("[data-item]")) {
    let room = 1;
    if (!whole) {
      // Measured from the lower edge: a thing comes as the body's upper edge passes over it.
      const box = item.getBoundingClientRect();
      const spot = { left: box.left - form.left, top: form.bottom - box.bottom, width: box.width, height: box.height };
      room = box.width ? fade * roomFor(spot, form.width, now) : 1;
    }
    item.style.filter = room >= 0.999 ? "" : `opacity(${room.toFixed(3)})`;
  }

  // The capsule's own two signs, in the middle of the body's height.
  const gone = clamp(1 - now.open / 0.25);
  small.style.opacity = gone >= 0.999 ? "1" : String(gone);
  small.style.visibility = whole ? "hidden" : "visible";
  small.style.translate = `-50% ${px(-Math.max(0, now.height - small.offsetHeight) / 2)}`;
}

/** `served`: the dock stood open before the script ran, so it has nothing to grow from.
    `ready`: it has its shape for this window, and can be measured. */
export function useCapsule(hidden: boolean, served: boolean, ready: boolean) {
  const dock = useRef<HTMLDivElement>(null);
  const body = useRef<ReturnType<typeof createBody>>(undefined);
  const aimed = useRef<boolean>(undefined);
  const latest = useRef(hidden);

  const measure = useRef((instant: boolean) => {
    const element = dock.current;
    if (!element) return;
    body.current ??= createBody((now, moving) => draw(element, now, moving), []);
    body.current.to(aimOf(element, latest.current), instant || isReduced());
    element.dataset.placed = "";
  });

  useLayoutEffect(() => {
    latest.current = hidden;
    const element = dock.current;
    if (!element || !ready) return;
    const first = aimed.current === undefined;
    const turned = !first && aimed.current !== hidden;
    aimed.current = hidden;
    // The keyboard's place goes with the body: to the capsule, and back to the button that closes.
    if (turned && element.contains(document.activeElement)) {
      const { row, small } = parts(element);
      // Unseen until the next step draws it, and there to be focused before then.
      (hidden ? small : row).style.visibility = "visible";
      (hidden ? small : element.querySelector<HTMLElement>('[aria-label="Close the dock"]')!).focus({ preventScroll: true });
    }
    // Come to from the gallery, it grows out of the capsule.
    if (first && !served) {
      latest.current = true;
      measure.current(true);
      latest.current = hidden;
      const frame = requestAnimationFrame(() => measure.current(false));
      return () => cancelAnimationFrame(frame);
    }
    measure.current(first);
  }, [hidden, served, ready]);

  // What changes its size by itself: the window, typefaces that arrive, and what a row holds.
  useLayoutEffect(() => {
    const element = dock.current;
    if (!element || !ready) return;
    const { row, small } = parts(element);
    const size = () => `${window.innerWidth} ${window.innerHeight}`;
    let window_ = size();
    let first = true;
    const watch = new ResizeObserver(() => {
      // The observer reports once as it starts, which is left to what is above.
      if (first) return void (first = false);
      // When it is the window that changes, everything moves and nothing is followed.
      measure.current(size() !== window_);
      window_ = size();
    });
    watch.observe(row);
    watch.observe(small);
    return () => watch.disconnect();
  }, [ready]);

  useLayoutEffect(
    () => () => {
      body.current?.dispose();
      body.current = undefined;
      aimed.current = undefined;
    },
    [],
  );

  return dock;
}
