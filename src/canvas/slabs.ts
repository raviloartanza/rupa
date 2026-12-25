// A slab of the canvas: where it belongs, where it is in a frame, and the light it throws.
// The canvas decides what stands; the arithmetic of a frame is here.

import type { Layout, Point } from "./layout";
import { bend, cover, quadOf, radiusOf, type Camera, type Pose, type Quad } from "./projection";
import type { Lamp, Slab } from "./room";

/** A slab as it stands: where it belongs, where it is coming from, and how it answers. */
export type Standing = {
  key: string;
  theme: number;
  room: Slab;
  /** Where it belongs, in the lattice's pixels; how deep; and how lit. */
  at: Point;
  depth: number;
  dim: number;
  from: { x: number; y: number; depth: number; dim: number };
  /** 0 at `from`, 1 where it belongs. */
  t: number;
  /** Faded into the mist because it does not match. */
  ghost: boolean;
  lit: number;
  answer: number;
  press: number;
  flare: number;
  /** A sheen crossing its edge: -1 none, else from 0 to 1. */
  sheen: number;
  /** How much of its light reaches the room, where only the panel in front is a lamp. */
  throwing: number;
  /** Where its light is heading (canvas.ts). */
  aim: number;
  // Of the frame being drawn.
  now: { x: number; y: number; depth: number; dim: number };
  pose: Pose;
  quad: Quad;
  /** Distance from the middle of the view, in places of the lattice. */
  middle: number;
  /** The same as far as the light goes: matches that were gathered stay near to evenly lit. */
  far: number;
  light: number;
  seen: boolean;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

export type Frame = {
  layout: Layout;
  view: Camera;
  place: Point;
  velocity: Point;
  zoom: number;
  /** 0 on the endless canvas, 1 where matches stand gathered. */
  gathered: number;
  reduced: boolean;
  /** The flight into `target`: 0 on the canvas, 1 when it covers the window. */
  dive: number;
  target: Standing | null;
  /** The slab under the pointer, and how far it turns towards it, in radians. */
  pointed: Standing | null;
  tilt: Point;
};

/** The box of a slab's front face on screen. */
export function boxOf(quad: Quad) {
  const xs = quad.map((point) => point.x);
  const ys = quad.map((point) => point.y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

/** How much of its own light a slab shows: what the room has not taken from it. */
export const shownOf = (slab: Standing, frame: Pick<Frame, "dive" | "target">) =>
  slab.now.dim * slab.lit * (slab === frame.target ? 1 : 1 - smooth(0.3, 0.92, frame.dive));

/**
 * Whether slabs are on their way between the canvas and the grid, `line` of the way there.
 * Turned as they are, those that cross would be cut through one another by depth, along a
 * slant: on the way each is drawn whole, the farther first. At either end none crosses another.
 */
export const crossing = (line: number) => line > 0 && line < 1;

/** A slab stood where none was, for a box of the grid to fly from or to: `line:<theme>`. */
export const STOOD = "line:";

/**
 * How much of a slab is drawn `line` of the way to the grid. What the grid has no place for thins
 * away: painted in the ground's colour instead, it would stand as a hole in the panels flying to
 * their places. One stood only for its box comes as it flies, or it would stand as a dark slab.
 */
export const presenceOf = ({ key }: Pick<Standing, "key">, boxed: boolean, line: number) =>
  !boxed ? 1 - line : key.startsWith(STOOD) ? line : 1;

/**
 * Puts every slab where this frame has it. Returns the one in front: the nearest to the
 * middle of those that match.
 */
export function poseSlabs(slabs: Iterable<Standing>, frame: Frame): Standing | null {
  const { layout, view, place, velocity, dive, target } = frame;
  const radius = radiusOf(layout);
  const unit = { x: layout.pitch.x * frame.zoom, y: layout.pitch.y * frame.zoom };
  const end = cover(layout);
  let front: Standing | null = null;

  for (const slab of slabs) {
    const { now, from, at } = slab;
    now.x = lerp(from.x, at.x, slab.t);
    now.y = lerp(from.y, at.y, slab.t);
    now.depth = lerp(from.depth, slab.depth, slab.t);
    now.dim = lerp(from.dim, slab.dim, slab.t);

    let dx = now.x - place.x;
    let dy = now.y - place.y;
    slab.middle = Math.hypot(dx / unit.x, dy / unit.y);
    if (!frame.reduced) {
      // What stands further out follows a moment later.
      const behind = clamp(slab.middle - 0.3, 0, 1.6) * 0.036;
      dx += clamp(velocity.x * behind, -80, 80);
      dy += clamp(velocity.y * behind, -80, 80);
    }
    // Gathered, the rows stand flat: every name keeps the room that was left for it.
    const pose = bend(dx, dy, radius, 1, 1 - frame.gathered);
    pose.z += now.depth + slab.answer * 24 - slab.press * 10;
    if (!frame.reduced) {
      const turned = frame.pointed === slab;
      pose.ry += clamp(velocity.x / 15000, -0.085, 0.085) + (turned ? frame.tilt.y : 0);
      pose.rx += clamp(velocity.y / 15000, -0.06, 0.06) + (turned ? frame.tilt.x : 0);
    }
    if (dive > 0 && slab === target) {
      pose.x = lerp(pose.x, 0, dive);
      pose.y = lerp(pose.y, end.y, dive);
      pose.z = lerp(pose.z, 0, dive);
      pose.rx = lerp(pose.rx, 0, dive);
      pose.ry = lerp(pose.ry, 0, dive);
    }
    slab.pose = pose;
    slab.quad = quadOf(pose, layout.slab, view);
    slab.far = slab.middle * (1 - 0.6 * frame.gathered);
    slab.light = shownOf(slab, frame) * lerp(1 - 0.63 * smooth(0.12, 0.95, slab.far), 1, slab.answer);
    const box = boxOf(slab.quad);
    slab.seen = box.right > -40 && box.left < layout.width + 40 && box.bottom > -40 && box.top < layout.height + 40;
    if (!slab.ghost && (!front || slab.middle < front.middle)) front = slab;
  }
  return dive > 0 ? target : front;
}

/** The lamps of a frame, the one in front first. */
export function lampsOf(slabs: readonly Standing[], frame: Pick<Frame, "dive">, lamped: (theme: number) => boolean): Lamp[] {
  return slabs
    .filter((slab) => !slab.ghost && slab.seen && slab.throwing > 0.01 && lamped(slab.theme))
    .sort((a, b) => a.middle - b.middle)
    .map((slab) => {
      const [topLeft, topRight, bottomRight, bottomLeft] = slab.quad;
      const left = (topLeft.x + bottomLeft.x) / 2;
      const right = (topRight.x + bottomRight.x) / 2;
      const top = (topLeft.y + topRight.y) / 2;
      const bottom = (bottomLeft.y + bottomRight.y) / 2;
      // The slab in front throws the most.
      const inFront = 1 - smooth(0.15, 1, slab.middle);
      return {
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        halfWidth: Math.abs(right - left) / 2,
        halfHeight: Math.abs(bottom - top) / 2,
        row: slab.theme,
        strength: slab.throwing * slab.light * (0.5 + 0.5 * inFront + slab.flare) * (1 - frame.dive),
      };
    });
}

/**
 * The slabs beside one, which spill their colours onto it: each as its offset (y upwards),
 * its preview's row, and its strength. Writes six, unused ones with no strength.
 */
export function spillOnto(
  slab: Standing,
  slabs: readonly Standing[],
  layout: Layout,
  strengthOf: (other: Standing) => number,
  into: { set(x: number, y: number, z: number, w: number): unknown; w: number }[],
) {
  let count = 0;
  for (const other of slabs) {
    if (count === into.length) break;
    if (other === slab || other.ghost) continue;
    const dx = other.now.x - slab.now.x;
    const dy = other.now.y - slab.now.y;
    if (Math.abs(dx) > layout.pitch.x * 1.2 || Math.abs(dy) > layout.pitch.y * 1.2) continue;
    into[count++].set(dx, -dy, other.theme, strengthOf(other));
  }
  for (; count < into.length; count++) into[count].w = 0;
}
