// The body of the navbar (DESIGN.md, Navbar): one ground that takes the shape of what it
// holds: small, open in its row, grown downward for a menu, or a sheet. Its contents are let
// in as there is room for them and never stand outside it, and every movement goes on from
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

/** What the body is to become: its size, whether it is open, and the menu it holds. */
export type Aim = Size & { open: boolean; panel?: string };
/** A menu's contents this moment: how much of them is in, and how far to the side. */
export type Panel = { shown: number; aside: number };
export type Now = Size & { open: number; panels: Record<string, Panel> };

/** How far to the side a menu stands as it passes to the next. */
const ASIDE = 48;

/**
 * Takes the body to each new aim and calls `draw` at every step. `order` names the menus as
 * they stand in the row, which says which way one passes to the next.
 */
export function createBody(draw: (now: Now, moving: boolean) => void, order: readonly string[]) {
  const now: Now = { width: 0, height: 0, open: 0, panels: Object.fromEntries(order.map((id) => [id, { shown: 0, aside: 0 }])) };
  let aim: Aim | undefined;
  // Each thing on its way, by name, so that the next of its name ends it whole: a tween of
  // which only the values are taken before it has set out stays where it is, for good.
  const running = new Map<string, gsap.core.Tween>();
  const moving = () => [...running.values()].some((tween) => tween.progress() < 1);
  const step = () => draw(now, moving());

  const stop = (...names: string[]) => {
    for (const name of names) {
      running.get(name)?.kill();
      running.delete(name);
    }
  };
  const tween = (name: string, target: object, vars: gsap.TweenVars) => {
    stop(name);
    running.set(name, gsap.to(target, { onUpdate: step, onComplete: () => draw(now, moving()), ...vars }));
  };

  return {
    /** Draws where it is again, over contents that have changed. */
    redraw: step,
    to(next: Aim, instant: boolean) {
      const last = aim;
      aim = next;
      const panel = next.panel;
      if (instant || !last) {
        stop(...running.keys());
        Object.assign(now, { width: next.width, height: next.height, open: Number(next.open) });
        for (const [id, held] of Object.entries(now.panels)) Object.assign(held, { shown: Number(id === panel), aside: 0 });
        draw(now, false);
        return;
      }
      // Drawing in, the contents leave first and the body follows them.
      const closing = !next.open || (!!last.panel && !panel && last.open);
      const duration = closing ? OUT : DURATION.breathe;
      tween("size", now, { width: next.width, height: next.height, duration, delay: closing ? duration * 0.15 : 0, ease: "settle" });
      tween("open", now, { open: Number(next.open), duration: closing ? duration * 0.6 : duration, ease: closing ? "none" : "settle" });

      const way = panel && last.panel ? Math.sign(order.indexOf(panel) - order.indexOf(last.panel)) : 0;
      // How much of another menu is still to be seen.
      const other = Math.max(0, ...Object.entries(now.panels).map(([id, held]) => (id === panel ? 0 : held.shown)));
      for (const [id, held] of Object.entries(now.panels)) {
        if (id === panel) {
          // Beside a menu that is leaving, it comes as that one is nearly gone, or both would be
          // read through each other.
          if (way && held.shown === 0) held.aside = way * ASIDE;
          tween(`${id} shown`, held, { shown: 1, duration: way ? duration * 0.5 : DURATION.press, delay: way ? duration * 0.18 * other : 0, ease: "none" });
          tween(`${id} aside`, held, { aside: 0, duration, ease: "settle" });
          continue;
        }
        // One that was still on its way is called off.
        stop(`${id} shown`, `${id} aside`);
        if (held.shown > 0) {
          tween(`${id} shown`, held, { shown: 0, duration: duration * (way ? 0.3 : 0.8), ease: "none" });
          if (way) tween(`${id} aside`, held, { aside: -way * ASIDE, duration, ease: "settle" });
        }
      }
      step();
    },
    dispose: () => stop(...running.keys()),
  };
}
