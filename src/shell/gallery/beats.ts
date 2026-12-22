// When each of the rows below the carried one starts to fall onto the wall, so that every
// row has a beat of its own, however many there are, and the last panel has landed when the
// scene's time is up (DESIGN.md, Motion).
import { CARRY, DURATION } from "../../motion/names";

export function fallsAt(below: number, along: number, deepest: number, columns: number) {
  const latest = DURATION.scene - CARRY.hang - (columns - 1) * CARRY.each;
  const rowUp = Math.min(CARRY.rowUp, (latest - CARRY.up) / Math.max(deepest, 1));
  return CARRY.up + below * rowUp + along * CARRY.each;
}
