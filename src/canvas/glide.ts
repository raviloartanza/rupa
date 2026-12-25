// How the room moves under a hand: the throw and its run-out, the soft resistance at an
// edge, and where a swipe comes to rest. Pure; the canvas's one clock gives the time.

import { cellAt, placeOf, type Layout, type Point } from "./layout";

/** The time constant of a throw: it runs its speed times this, and slows as a wheel does. */
export const RUN = 0.32;

export type Sample = { t: number; x: number; y: number };

/**
 * A critically damped spring at `t` seconds: from a place and a speed to rest at `to`.
 * Thrown with a speed of `omega` times the distance, it is a plain exponential run-out.
 */
export function spring(from: number, velocity: number, to: number, omega: number, t: number) {
  const a = from - to;
  const b = velocity + omega * a;
  const decay = Math.exp(-omega * t);
  return { x: to + (a + b * t) * decay, v: (b - omega * (a + b * t)) * decay };
}

/** Past an edge a movement gives way ever less, by no more than `room`. */
export function rubber(value: number, min: number, max: number, room: number) {
  const over = value > max ? value - max : value < min ? value - min : 0;
  if (!over) return value;
  const edge = over > 0 ? max : min;
  return edge + Math.sign(over) * room * (1 - 1 / ((Math.abs(over) * 0.55) / room + 1));
}

/** The speed of a drag over its last 90 ms, in units a second. `now` and `t` in ms. */
export function velocityOf(samples: readonly Sample[], now: number): Point {
  const recent = samples.filter((sample) => now - sample.t <= 90);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || last.t - first.t < 8) return { x: 0, y: 0 };
  const seconds = (last.t - first.t) / 1000;
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

/** `value` on its way to `to`: the gap closes by e every `tau` seconds. */
export const approach = (value: number, to: number, seconds: number, tau: number) =>
  to + (value - to) * Math.exp(-seconds / tau);

/** For what changes by itself, such as the colour of the room's light: two approaches in a
    row, so that it starts as softly as it ends (DESIGN.md, Motion), and is there after about
    `long` seconds. `aim` is what the first has reached. */
export function soften(value: number, aim: number, to: number, seconds: number, long: number): [value: number, aim: number] {
  const next = approach(aim, to, seconds, long / 6);
  return [approach(value, next, seconds, long / 6), next];
}

/**
 * Where a swipe that began at `from` and would run out at `projected` comes to rest: one
 * place whole in the middle. A short swipe that means it moves one place on.
 */
export function settleAt(layout: Layout, from: Point, projected: Point): Point {
  const start = cellAt(layout, from.x, from.y);
  let cell = cellAt(layout, projected.x, projected.y);
  if (cell.column === start.column && cell.row === start.row) {
    const home = placeOf(layout, start.column, start.row);
    const across = (projected.x - home.x) / layout.pitch.x;
    const down = (projected.y - home.y) / layout.pitch.y;
    if (Math.max(Math.abs(across), Math.abs(down)) > 0.14) {
      cell =
        Math.abs(across) >= Math.abs(down)
          ? { column: start.column + Math.sign(across), row: start.row }
          : { column: start.column, row: start.row + Math.sign(down) };
    }
  }
  return placeOf(layout, cell.column, cell.row);
}
