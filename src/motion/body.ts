// The body of the navbar (DESIGN.md, Navbar): one ground that takes the shape of what it
// holds: small, open in its row, or a sheet. Its contents are let in as there is room for them and never stand outside it, and every movement goes on from
// where the body is (DESIGN.md, Motion, "Nothing blinks"). This is only the movement: the
// component that holds the bar measures what is to be held and draws each step of it.
import { gsap } from "./index";
import { DURATION, OUT } from "./names";

export type Size = { width: number; height: number };
/** Where a thing of the contents stands, from the top left corner of the form that holds it. */
export type Spot = { left: number; top: number; width: number; height: number };

/**
 * How much of a thing there is room for, from 0 to 1. Its form, so wide, is centred on the
 * body, and both begin at the same top: a thing comes as the body's end or lower edge passes
 * over it.
 */
export function roomFor(spot: Spot, form: number, body: Size) {
  const cut = Math.max(0, (form - body.width) / 2 - Math.min(spot.left, form - spot.left - spot.width));
  const across = 1 - cut / (0.6 * spot.width);
  const down = (body.height - spot.top) / (0.6 * spot.height);
  return Math.max(0, Math.min(1, across, down));
}

/** The body around a form so wide and high, as a cut of the form's own box. */
export function clipFor(form: Size, body: Size, radius: number) {
  const side = (form.width - body.width) / 2;
  return `inset(0px ${side}px ${form.height - body.height}px ${side}px round ${radius}px)`;
}

/** What the body is to become: its size, and whether it is open. */
export type Aim = Size & { open: boolean };
export type Now = Size & { open: number };

/** Takes the body to each new aim and calls `draw` at every step. */
export function createBody(draw: (now: Now, moving: boolean) => void) {
  const now: Now = { width: 0, height: 0, open: 0 };
  let aim: Aim | undefined;
  // Each thing on its way, by name, so that the next of its name ends it whole: a tween of
  // which only the values are taken before it has set out stays where it is, for good.
  const running = new Map<string, gsap.core.Tween>();
  const moving = () => [...running.values()].some((tween) => tween.progress() < 1);
  const step = () => draw(now, moving());

  const stop = () => {
    for (const tween of running.values()) tween.kill();
    running.clear();
  };
  const tween = (name: string, vars: gsap.TweenVars) => {
    running.get(name)?.kill();
    running.set(name, gsap.to(now, { onUpdate: step, onComplete: step, ...vars }));
  };

  return {
    /** Draws where it is again, over contents that have changed. */
    redraw: step,
    to(next: Aim, instant: boolean) {
      const first = !aim;
      aim = next;
      if (instant || first) {
        stop();
        Object.assign(now, { width: next.width, height: next.height, open: Number(next.open) });
        draw(now, false);
        return;
      }
      // Drawing in, the contents leave first and the body follows them.
      const closing = !next.open;
      const duration = closing ? OUT : DURATION.breathe;
      tween("size", { width: next.width, height: next.height, duration, delay: closing ? duration * 0.15 : 0, ease: "settle" });
      tween("open", { open: Number(next.open), duration: closing ? duration * 0.6 : duration, ease: closing ? "none" : "settle" });
      step();
    },
    dispose: stop,
  };
}
