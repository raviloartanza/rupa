// How the canvas moves: the durations and curves of DESIGN.md (Motion) under its names,
// and the measures of its effects. In seconds and pixels.

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

export const DURATION = {
  press: 0.12,
  small: 0.24,
  breathe: 0.42,
  light: 0.6,
  fly: 0.9,
  /** "Pick for me": the room rushes past and slows like a wheel. */
  pick: 1.6,
  /** Under reduced motion a flight is a fade of this length. */
  fade: 0.12,
} as const;

/** The four numbers of a cubic-bezier. `spin` is the wheel of "Pick for me". */
export const CURVE = {
  settle: "0.16, 1, 0.3, 1",
  travel: "0.7, 0, 0.2, 1",
  spin: "0.32, 0, 0.08, 1",
} as const;

/** Gathering: each panel starts this long after the one before, and the last no later. */
export const GATHER = { each: 0.025, most: 0.4 };

/** The opening: panels light one after another from the middle out, 1.5 s in all. */
export const OPENING = { each: 0.09, whole: 1.5, held: 0.3 };

/** Left alone this long, the room drifts this far a second. */
export const DRIFT = { after: 6, speed: 6 };

/** The camera draws back by this share at speed. */
export const PULL = 0.08;

/** The curves as GSAP eases, under names no other part of a page would take. */
export const EASE = { settle: "canvas-settle", travel: "canvas-travel", spin: "canvas-spin" } as const;

export function registerEases() {
  gsap.registerPlugin(CustomEase);
  for (const name of Object.keys(EASE) as (keyof typeof EASE)[]) CustomEase.create(EASE[name], CURVE[name]);
}
