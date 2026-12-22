// What makes the hung list a rail (DESIGN.md, Swinging rail): drag, throw, wheel, keys,
// the swing of every hanger, "Pick for me", and the travel of panels as they are
// rearranged. It moves transforms only, and publishes where the rail is (rail/state.ts).
import { DURATION, Draggable, Flip, gsap, PANEL_LAG, PICK_RUN, REARRANGE_EACH, STAGGER } from "../../motion";
import { resting, step, SWING, TURN, type Spring } from "../../motion/spring";
import { halt, run } from "../../motion/swing";
import { publish } from "../../rail/state";
import { bounds, centres, clamp, nearest } from "../../rail/track";
import type { Arrangement } from "../storage";

export type RailControl = {
  /** Before the list changes: where every panel is. */
  capture(): void;
  /** After it changed: hang the panels in their new places. */
  arranged(): void;
  pick(slug: string, onStop: () => void): void;
  destroy(): void;
};

type Hanger = { sway: HTMLElement; hem: HTMLElement; swing: Spring; cloth: Spring; turn: Spring; moved: boolean };

/** Degrees of swing and of turn for each pixel a second of the rail. */
const LEAN = 0.006;
const TWIST = 0.004;
/** The cloth never strays further than this from its hanger. */
const SLACK = 6;

/** Where the rail was left, for the way back from a fitting room. */
let left = 0;

export function railControl(view: HTMLElement, track: HTMLElement, { reduced }: { reduced: boolean }): RailControl {
  const gone = new AbortController();
  const listen = { signal: gone.signal };
  const hangers = new Map<Element, Hanger>();
  const arrangement = () => view.dataset.arrangement as Arrangement;
  const phone = window.matchMedia("(max-width: 767px)");

  const items = () => [...track.children].filter((item): item is HTMLElement => !(item as HTMLElement).dataset.off);
  const boxes = () => items().map((item) => ({ left: item.offsetLeft, width: item.offsetWidth }));
  const middles = () => centres(boxes(), view.clientWidth);
  const limits = () => bounds(boxes(), track.offsetWidth, view.clientWidth);
  const within = (position: number) => {
    const { min, max } = limits();
    return clamp(position, min, max);
  };

  // Draggable and the tweens move a stand-in; the rail follows it.
  const stand = document.createElement("div");
  stand.style.cssText = "position:absolute;top:0;left:0;width:1px;height:1px;visibility:hidden;pointer-events:none";
  view.append(stand);
  const position = () => -(gsap.getProperty(stand, "x") as number);

  // The speed of the last half second, for the panels that swing a little after.
  let last = 0;
  let speed = 0;
  let clock = 0;
  const past: { at: number; speed: number }[] = [];
  const speedAt = (at: number) => past.findLast((sample) => sample.at <= at)?.speed ?? 0;

  function hanger(item: Element): Hanger {
    let found = hangers.get(item);
    if (!found) {
      const still = () => ({ value: 0, velocity: 0 });
      found = { sway: item.querySelector(".sway")!, hem: item.querySelector(".hem")!, swing: still(), cloth: still(), turn: still(), moved: false };
      hangers.set(item, found);
    }
    return found;
  }

  /** Moves one hanger on; false once it hangs still. */
  function sway(it: Hanger, lean: number, twist: number, seconds: number) {
    const atRest = resting(it.swing, lean) && resting(it.turn, twist) && resting(it.cloth, it.swing.value);
    if (atRest && !lean && !twist) {
      if (it.moved) {
        for (const spring of [it.swing, it.turn, it.cloth]) Object.assign(spring, { value: 0, velocity: 0 });
        it.sway.style.transform = it.hem.style.transform = "";
        it.moved = false;
      }
      return false;
    }
    step(it.swing, lean, seconds, SWING);
    step(it.turn, twist, seconds, TURN);
    // The cloth follows its hanger on the same spring, so it lags behind.
    step(it.cloth, it.swing.value, seconds, SWING);
    it.moved = true;
    it.sway.style.transform = `perspective(1400px) rotateY(${it.turn.value.toFixed(2)}deg) rotate(${it.swing.value.toFixed(2)}deg)`;
    it.hem.style.transform = `rotate(${clamp(it.cloth.value - it.swing.value, -SLACK, SLACK).toFixed(2)}deg)`;
    return true;
  }

  const frame = (seconds: number) => {
    const at = position();
    const raw = seconds > 0 ? (at - last) / seconds : 0;
    last = at;
    speed += (raw - speed) * Math.min(1, seconds * 18);
    if (Math.abs(speed) < 4 && Math.abs(raw) < 4) speed = 0;
    clock += seconds;
    past.push({ at: clock, speed });
    while (past[0].at < clock - 0.5) past.shift();
    publish(at, speed);

    let busy = speed !== 0 || drag.isPressed || drag.isThrowing || gsap.isTweening(stand);
    if (!reduced) {
      const shown = items();
      const first = Math.max(shown.findIndex((item) => item.offsetLeft + item.offsetWidth > at), 0);
      shown.forEach((item, i) => {
        const then = speedAt(clock - clamp(i - first, 0, 6) * PANEL_LAG);
        const lean = clamp(-then * LEAN, -SWING.most, SWING.most);
        if (sway(hanger(item), lean, clamp(then * TWIST, -TURN.most, TURN.most), seconds)) busy = true;
      });
    }
    return busy;
  };
  const wake = () => run(frame);

  function render() {
    track.style.transform = arrangement() === "rail" ? `translate3d(${-position()}px,0,0)` : "";
    wake();
  }
  function place(to: number) {
    gsap.set(stand, { x: -to });
    render();
  }

  /** Where the rail is heading, so that quick steps add up. */
  let goal = 0;
  function glide(to: number) {
    goal = within(to);
    gsap.killTweensOf(stand);
    if (reduced) place(goal);
    else gsap.to(stand, { x: -goal, duration: DURATION.sheet, ease: "settle", onUpdate: render });
  }
  const heading = () => (gsap.isTweening(stand) ? goal : position());
  const centre = (i: number) => glide(middles()[i] ?? 0);
  /** One panel on or back. */
  const along = (direction: number) => {
    const at = middles();
    centre(clamp(nearest(at, heading()) + direction, 0, at.length - 1));
  };

  /** A blow to one hanger, from a passing pointer or from being hung up. */
  function push(item: Element, velocity: number) {
    if (reduced) return;
    hanger(item).swing.velocity += velocity;
    hanger(item).moved = true;
    wake();
  }

  let picked: HTMLElement | undefined;
  /** The visitor has the rail now: it stops breathing and lets go of its pick. */
  function touched() {
    view.dataset.touched = "";
    delete picked?.dataset.picked;
    picked = undefined;
  }

  const applyBounds = () => {
    const { min, max } = limits();
    drag.applyBounds({ minX: -max, maxX: -min });
  };
  const [drag] = Draggable.create(stand, {
    type: "x",
    trigger: view,
    inertia: !reduced,
    edgeResistance: 0.8,
    minimumMovement: 4,
    dragClickables: true,
    maxDuration: 2.4,
    // On a phone, and by whole panels under reduced motion, it comes to rest on a panel.
    snap: { x: (x: number) => (phone.matches || reduced ? -(middles()[nearest(middles(), -x)] ?? -x) : x) },
    onPress() {
      gsap.killTweensOf(stand);
      touched();
      applyBounds();
    },
    onDragStart: () => void (view.dataset.dragging = ""),
    onDrag: render,
    onThrowUpdate: render,
    onDragEnd() {
      if (reduced) place(middles()[nearest(middles(), position())] ?? 0);
    },
    onRelease() {
      delete view.dataset.dragging;
      wake();
    },
  });

  // A wheel, or two fingers on a trackpad. Turning down moves the rail until it ends,
  // then the page scrolls as it would anywhere.
  let notches = 0;
  view.addEventListener(
    "wheel",
    (event) => {
      if (arrangement() !== "rail" || event.ctrlKey) return;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const delta = (sideways ? event.deltaX : event.deltaY) * (event.deltaMode === 1 ? 16 : 1);
      const { min, max } = limits();
      if (!sideways && (window.scrollY > 0 || (delta > 0 ? heading() >= max - 1 : heading() <= Math.max(min, 0) + 1))) return;
      event.preventDefault();
      touched();
      if (!reduced) return glide(heading() + delta);
      notches += delta;
      if (Math.abs(notches) >= 50) {
        along(Math.sign(notches));
        notches = 0;
      }
    },
    { ...listen, passive: false },
  );

  const target = (item: Element) => item.querySelector<HTMLElement>("a") ?? (item as HTMLElement);

  // Arrow keys move along the rail; Home and End go to its ends.
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const shown = items();
      const from = shown.findIndex((item) => item.contains(event.target as Node));
      const onPage = event.target === document.body;
      if (!shown.length || (from < 0 && !onPage)) return;
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      const end = { Home: 0, End: shown.length - 1 }[event.key];
      if (step === undefined && (end === undefined || onPage)) return;
      if (onPage && arrangement() !== "rail") return;
      event.preventDefault();
      touched();
      if (onPage) return along(step!);
      const to = end ?? clamp(from + step!, 0, shown.length - 1);
      // Focus by the keyboard is followed to the middle by the listener below.
      target(shown[to]).focus({ preventScroll: arrangement() === "rail", focusVisible: true } as FocusOptions);
      if (arrangement() === "rail") centre(to);
    },
    listen,
  );
  view.addEventListener(
    "focusin",
    (event) => {
      const element = event.target as HTMLElement;
      if (arrangement() !== "rail" || !element.matches(":focus-visible")) return;
      const i = items().findIndex((item) => item.contains(element));
      if (i >= 0) {
        touched();
        centre(i);
      }
    },
    listen,
  );

  // A pointer passing over a hanger gives it a nudge.
  let over: Element | null = null;
  let before = { x: 0, at: 0 };
  view.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || drag.isPressed) return;
      const pace = ((event.clientX - before.x) / Math.max(event.timeStamp - before.at, 8)) * 1000;
      before = { x: event.clientX, at: event.timeStamp };
      const item = (event.target as Element).closest(".hung");
      if (item && item !== over) {
        view.dataset.touched = "";
        push(item, -Math.sign(pace || 1) * clamp(Math.abs(pace) * 0.04, 12, 40));
      }
      over = item;
    },
    listen,
  );

  // Any input stops "Pick for me".
  let picking: gsap.core.Tween | undefined;
  const stop = () => {
    picking?.kill();
    picking = undefined;
  };
  for (const type of ["pointerdown", "wheel", "keydown"]) window.addEventListener(type, stop, { ...listen, capture: true, passive: true });

  const sized = new ResizeObserver(() => {
    applyBounds();
    place(within(position()));
  });
  sized.observe(view);

  applyBounds();
  last = arrangement() === "rail" ? within(left) : 0;
  place(last);

  let hung: ReturnType<typeof Flip.getState> | undefined;

  return {
    capture() {
      hung = Flip.getState(track.children);
    },

    arranged() {
      // A hanger is drawn in chalk when the visitor arrives, and not again each time it
      // is hung back up.
      view.dataset.arranged = "";
      stop();
      touched();
      gsap.killTweensOf(stand);
      if (arrangement() === "rail") drag.enable();
      else drag.disable();
      last = speed = 0;
      past.length = 0;
      place(0);
      applyBounds();
      const from = hung;
      hung = undefined;
      if (!from) return;
      if (reduced) {
        gsap.fromTo(track, { opacity: 0 }, { opacity: 1, duration: DURATION.press, clearProps: "opacity" });
        return;
      }
      const each = Math.min(REARRANGE_EACH, STAGGER.most / Math.max(items().length - 1, 1));
      // In a wall, the panels that leave are lifted out of the grid; hold its height while they fall.
      track.style.minHeight = `${track.offsetHeight}px`;
      Flip.from(from, {
        duration: DURATION.sheet,
        ease: "settle",
        stagger: each,
        scale: true,
        absoluteOnLeave: true,
        onComplete: () => void (track.style.minHeight = ""),
        // Those that return are hung up, and swing.
        onEnter: (entering) =>
          gsap.fromTo(
            entering,
            { opacity: 0, y: -48 },
            {
              opacity: 1,
              y: 0,
              duration: DURATION.sheet,
              ease: "settle",
              stagger: each,
              clearProps: "opacity,transform",
              onStart: () => entering.forEach((item, i) => push(item, i % 2 ? 36 : -36)),
            },
          ),
        // Those that leave drop off their clips and fade with their hangers. They are
        // already hidden, so they are shown again for as long as they fall.
        onLeave: (leaving) => {
          gsap.set(leaving, { display: "block" });
          gsap.to(leaving, { opacity: 0, duration: DURATION.sheet, ease: "gather", stagger: each, clearProps: "display,opacity" });
          gsap.to(
            leaving.map((item) => item.querySelector(".hem")!),
            { y: 140, rotation: (i: number) => (i % 2 ? 9 : -7), duration: DURATION.sheet, ease: "gather", stagger: each, clearProps: "transform" },
          );
        },
      });
    },

    pick(slug, onStop) {
      const shown = items();
      const i = shown.findIndex((item) => item.dataset.slug === slug);
      if (i < 0) return;
      touched();
      gsap.killTweensOf(stand);
      const arrive = () => {
        picking = undefined;
        picked = shown[i];
        picked.dataset.picked = "";
        push(picked, 44);
        target(picked).focus({ preventScroll: true });
        onStop();
      };
      const to = within(middles()[i]);
      if (reduced) {
        place(to);
        return arrive();
      }
      // It runs to the far end, then slows like a wheel onto the one picked.
      const { min, max } = limits();
      const far = to - min > max - to ? min : max;
      picking = gsap.to(stand, {
        keyframes: [
          { x: -far, duration: PICK_RUN * 0.34, ease: "power2.in" },
          { x: -to, duration: PICK_RUN * 0.66, ease: "power3.out" },
        ],
        onUpdate: render,
        onComplete: arrive,
      });
    },

    destroy() {
      left = position();
      stop();
      gone.abort();
      sized.disconnect();
      halt(frame);
      drag.kill();
      gsap.killTweensOf(stand);
      stand.remove();
      track.style.transform = track.style.minHeight = "";
      for (const item of hangers.values()) item.sway.style.transform = item.hem.style.transform = "";
    },
  };
}
