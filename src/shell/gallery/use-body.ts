"use client";

// What the navbar holds, measured and drawn at every step of its body (motion/body.ts): the
// ground takes the body's size, each thing of the contents comes as there is room for it,
// and the forms that hold them are cut to it, so that nothing stands outside it.
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { clipFor, createBody, roomFor, type Aim, type Now, type Spot } from "../../motion/body";
import { isReduced } from "../../motion/reduced";

type Held = { open: boolean | undefined; sheet: boolean };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const px = (value: number) => `${value}px`;

const parts = (bar: HTMLElement) => ({
  ground: bar.querySelector<HTMLElement>(".nav-capsule")!,
  small: bar.querySelector<HTMLElement>(".nav-small")!,
  full: bar.querySelector<HTMLElement>(".nav-full")!,
});

/** What the body is to become: around the small form, the row, or the sheet. */
function aimOf(bar: HTMLElement, { open }: Held): Aim {
  const { small, full } = parts(bar);
  const form = open ? full : small;
  return { open: !!open, width: form.offsetWidth, height: form.offsetHeight };
}

/** Where a thing stands in the form that is centred on the body, its top at the body's. */
function spotOf(item: HTMLElement, full: HTMLElement): Spot {
  let left = 0;
  let top = 0;
  for (let one: HTMLElement | null = item; one && one !== full; one = one.offsetParent as HTMLElement | null) {
    left += one.offsetLeft;
    top += one.offsetTop;
  }
  return { left, top: top - full.scrollTop, width: item.offsetWidth, height: item.offsetHeight };
}

function draw(bar: HTMLElement, sheet: boolean, now: Now, moving: boolean) {
  const { ground, small, full } = parts(bar);
  const radius = sheet ? 22 - 2 * now.open : Math.min(28, now.height / 2);
  ground.style.width = px(now.width);
  ground.style.height = px(now.height);
  ground.style.borderRadius = px(radius);
  bar.toggleAttribute("data-moving", moving);

  // The small form is nearly gone before the other is read through it, and it stands in the
  // middle of the body's height, so that no part of a body on its way is left bare.
  const gone = clamp(1 - now.open / 0.25);
  small.style.opacity = gone >= 0.999 ? "" : String(gone);
  small.style.visibility = gone ? "" : "hidden";
  const spare = Math.max(0, now.height - small.offsetHeight) / 2;
  small.style.transform = gone && spare ? `translateY(${px(spare)})` : "";
  const fade = clamp((now.open - 0.1) / 0.6);
  const form = { width: full.offsetWidth, height: full.offsetHeight };
  // Open and at rest nothing is cut: names that hang below the icons are seen.
  full.style.clipPath = !moving && now.open === 1 ? "" : clipFor(form, now, radius);

  for (const item of full.querySelectorAll<HTMLElement>("[data-item]")) {
    // The rows of a sheet run its whole width: they come as the body's lower edge passes
    // over them, and the body's sides cut them until it is as wide.
    const body = sheet ? { width: form.width, height: now.height } : now;
    const room = !moving && now.open === 1 ? fade : fade * roomFor(spotOf(item, full), form.width, body);
    item.style.filter = room >= 0.999 ? "" : `opacity(${room.toFixed(3)})`;
    // A row of the sheet comes into it from above.
    item.style.transform = sheet && room > 0 && room < 0.999 ? `translateY(${px((room - 1) * 8)})` : "";
  }
}

export function useBody(bar: RefObject<HTMLElement | null>, held: Held) {
  const body = useRef<ReturnType<typeof createBody>>(undefined);
  const now = useRef(held);
  const last = useRef("");

  const measure = useRef((instant: boolean) => {
    const element = bar.current;
    if (!element || now.current.open === undefined) return;
    body.current ??= createBody((state, moving) => draw(element, now.current.sheet, state, moving));
    const aim = aimOf(element, now.current);
    const said = JSON.stringify([aim, now.current.sheet]);
    if (said === last.current) return body.current.redraw();
    const first = !last.current;
    last.current = said;
    body.current.to(aim, instant || first || isReduced());
    element.setAttribute("data-placed", "");
  });

  useLayoutEffect(() => {
    now.current = held;
    measure.current(false);
  });

  // What changes its size by itself: the window, typefaces that arrive, and what a row holds.
  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const { small, full } = parts(element);
    let window_ = `${window.innerWidth} ${window.innerHeight}`;
    const watch = new ResizeObserver(() => {
      const size = `${window.innerWidth} ${window.innerHeight}`;
      // When it is the window that changes, everything moves and nothing is followed.
      measure.current(size !== window_);
      window_ = size;
    });
    for (const one of [element, small, full]) watch.observe(one);
    return () => watch.disconnect();
  });

  useEffect(
    () => () => {
      body.current?.dispose();
      body.current = undefined;
      last.current = "";
    },
    [],
  );
}
