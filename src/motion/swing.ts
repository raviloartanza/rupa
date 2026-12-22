// What moves by itself until it rests, on one ticker: every swing in the shell.
import gsap from "gsap";
import { resting, step, SWING, type Physics, type Spring } from "./spring";

/** Moves on by the given seconds; returns false once it rests. */
export type Moving = (seconds: number) => boolean;

const moving = new Set<Moving>();
/** What draws the frame once everything has moved: a scene laid over the page. */
const drawing = new Set<Moving>();

function tick(_time: number, milliseconds: number) {
  for (const set of [moving, drawing]) for (const move of set) if (!move(milliseconds / 1000)) set.delete(move);
  if (!moving.size && !drawing.size) gsap.ticker.remove(tick);
}

function add(set: Set<Moving>, move: Moving) {
  if (!moving.size && !drawing.size) gsap.ticker.add(tick);
  set.add(move);
}

export const run = (move: Moving) => add(moving, move);
/** Like run, but after everything run() moves in the same frame. */
export const drawAfter = (draw: Moving) => add(drawing, draw);

export function halt(move: Moving) {
  moving.delete(move);
  drawing.delete(move);
}

/** One swinging value: lean says where it hangs, push gives it a blow, draw paints it. */
export function swinging(draw: (value: number) => void, physics: Physics = SWING) {
  const spring: Spring = { value: 0, velocity: 0 };
  let target = 0;
  const move: Moving = (seconds) => {
    step(spring, target, seconds, physics);
    const more = !resting(spring, target);
    if (!more) Object.assign(spring, { value: target, velocity: 0 });
    draw(spring.value);
    return more;
  };
  return {
    lean(to: number) {
      if (to === target && resting(spring, to)) return;
      target = to;
      run(move);
    },
    push(velocity: number) {
      spring.velocity += velocity;
      run(move);
    },
    stop: () => halt(move),
  };
}
