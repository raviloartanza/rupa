// Where the rail is and how fast it moves, in one place: the hangers swing by it, the
// headline answers to it on touch, and a scene drawn over the rail reads it too.

export type RailState = {
  /** Pixels travelled (rail/track.ts). */
  position: number;
  /** Pixels a second, positive as the panels move to the left. */
  speed: number;
};

export const rail: RailState = { position: 0, speed: 0 };

type Listener = (state: RailState) => void;
const listeners = new Set<Listener>();

/** Written by whatever moves the rail, once a frame while it does. */
export function publish(position: number, speed: number) {
  rail.position = position;
  rail.speed = speed;
  for (const listener of listeners) listener(rail);
}

/** Hears every change; returns what stops it. */
export function onRail(listener: Listener) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
