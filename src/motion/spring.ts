// The swing of DESIGN.md (Motion): a damped spring. It is pure, so that whatever hangs,
// in the page or in a scene, swings by the same numbers.

export type Spring = { value: number; velocity: number };
export type Physics = { stiffness: number; damping: number; mass: number; most?: number };

/** Rotation in degrees about the point a thing hangs from, at most 14 either way. */
export const SWING = { stiffness: 90, damping: 9, mass: 1, most: 14 };
/** The hanger turning about its hook, at most 10 degrees. */
export const TURN = { ...SWING, most: 10 };

/** The longest step that is integrated at once; a later frame is taken in several. */
const SLICE = 1 / 240;

/** Moves the spring on by the given time towards its target. */
export function step(spring: Spring, target: number, seconds: number, { stiffness, damping, mass, most = Infinity }: Physics) {
  const goal = Math.min(Math.max(target, -most), most);
  const time = Math.min(seconds, 0.25);
  const slices = Math.ceil(time / SLICE);
  for (let i = 0; i < slices; i++) {
    const force = -stiffness * (spring.value - goal) - damping * spring.velocity;
    spring.velocity += (force / mass) * (time / slices);
    spring.value += spring.velocity * (time / slices);
    if (Math.abs(spring.value) > most) {
      spring.value = Math.sign(spring.value) * most;
      spring.velocity = 0;
    }
  }
}

/** True once nothing of the movement could be seen. */
export const resting = (spring: Spring, target: number) => Math.abs(spring.velocity) < 0.05 && Math.abs(spring.value - target) < 0.02;
