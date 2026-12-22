// What moves by itself until it rests, on one ticker: every swing in the shell.
import gsap from "gsap";
import { resting, step, SWING, type Physics, type Spring } from "./spring";

/** Moves on by the given seconds; returns false once it rests. */
export type Moving = (seconds: number) => boolean;

const moving = new Set<Moving>();

function tick(_time: number, milliseconds: number) {
  for (const move of moving) if (!move(milliseconds / 1000)) moving.delete(move);
  if (!moving.size) gsap.ticker.remove(tick);
}

export function run(move: Moving) {
  if (!moving.size) gsap.ticker.add(tick);
  moving.add(move);
}

export function halt(move: Moving) {
  moving.delete(move);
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
