// The room's geometry. Places of the lattice are laid on the inside of a wide sphere
// around the visitor, and seen by a camera that looks straight ahead. At the plane of the
// slab in front, one unit of the room is one CSS pixel, so that the middle of the room is
// drawn as sharp as a page.

import type { Layout, Point } from "./layout";

/** A slab never turns further towards the visitor than this (DESIGN.md: 22 degrees). */
export const TURN = (22 * Math.PI) / 180;

/** The vertical field of view. A long lens: the sphere reads, and nothing is distorted. */
const FIELD = (30 * Math.PI) / 180;

/** Where a slab stands and how it is turned; `scale` where it is not its own size. */
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; scale?: number };
export type Camera = {
  /** The distance at which one unit of the room is one pixel. */
  focal: number;
  /** How far back the camera stands now. */
  distance: number;
  width: number;
  /** Where the camera looks, from the top of the window. */
  centre: number;
};
export type Quad = [Point, Point, Point, Point];

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

export const focalOf = ({ height }: Pick<Layout, "height">) => height / 2 / Math.tan(FIELD / 2);

/** The radius of the sphere: a neighbour in the row turns by the whole 22 degrees. */
export const radiusOf = ({ pitch, width, height }: Layout) => Math.max(pitch.x * 2.7, width * 1.5, height * 1.2);

/** How near the sides of a row come, as a share of what the sphere itself would bring them.
    All of it draws a neighbour so large that less of it is seen. The rows above and below
    come as near as ever: brought less, they would close on the name under the panel in front. */
const NEAR = 0.25;

/** Where a slab stands for an offset from the middle, in pixels of the lattice (y down).
    `turn` is how much of the curve is left; `rows` the same for the curve from row to row,
    which draws the rows closer on screen than they stand. */
export function bend(dx: number, dy: number, radius: number, turn = 1, rows = turn): Pose {
  // Past a right angle's half the sphere would fold over; what is that far is in the mist.
  const across = clamp(dx / radius, 0.9);
  const down = clamp(dy / radius, 0.9);
  return {
    x: turn ? radius * Math.sin(across) + (dx - across * radius) : dx,
    y: rows ? -(radius * Math.sin(down) + (dy - down * radius)) : -dy,
    z: radius * (turn * NEAR * (1 - Math.cos(across)) + rows * (1 - Math.cos(down))),
    rx: -clamp(dy / radius, TURN) * rows,
    ry: -clamp(dx / radius, TURN) * turn,
  };
}

/** A point of a slab, given from its centre, as a point of the room. */
function corner(pose: Pose, ownX: number, ownY: number) {
  const x = ownX * (pose.scale ?? 1);
  const y = ownY * (pose.scale ?? 1);
  // As three.js applies a rotation in the order XYZ: about y first, then about x.
  const cy = Math.cos(pose.ry);
  const sy = Math.sin(pose.ry);
  const cx = Math.cos(pose.rx);
  const sx = Math.sin(pose.rx);
  const turnedX = x * cy;
  const turnedZ = -x * sy;
  return { x: pose.x + turnedX, y: pose.y + y * cx - turnedZ * sx, z: pose.z + y * sx + turnedZ * cx };
}

export function project(point: { x: number; y: number; z: number }, camera: Camera): Point {
  const scale = camera.focal / Math.max(1, camera.distance - point.z);
  return { x: camera.width / 2 + point.x * scale, y: camera.centre - point.y * scale };
}

/** A slab's front face on the screen: top left, top right, bottom right, bottom left. */
export function quadOf(pose: Pose, slab: { width: number; height: number }, camera: Camera): Quad {
  const w = slab.width / 2;
  const h = slab.height / 2;
  return [
    project(corner(pose, -w, h), camera),
    project(corner(pose, w, h), camera),
    project(corner(pose, w, -h), camera),
    project(corner(pose, -w, -h), camera),
  ];
}

export function inside(quad: Quad, { x, y }: Point) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const side = Math.sign((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x));
    if (side && sign && side !== sign) return false;
    sign ||= side;
  }
  return true;
}

/** Whether a slab leaves nothing of the window beside it, to within a pixel. */
export function covers(quad: Quad, { width, height }: { width: number; height: number }) {
  return [
    { x: 1, y: 1 },
    { x: width - 1, y: 1 },
    { x: width - 1, y: height - 1 },
    { x: 1, y: height - 1 },
  ].every((point) => inside(quad, point));
}

/** How far past the window the flight into a theme takes its slab. */
const PAST = 1.1;

/**
 * Where a flat slab and the camera stand at the end of the way into a theme: past every edge
 * of the window, in its middle. The slab is one colour well before that, so nothing is lost
 * beside the window, and the window is covered while the camera still comes to rest.
 */
export function cover(layout: Layout) {
  const scale = PAST * Math.max(layout.width / layout.slab.width, layout.height / layout.slab.height);
  return { distance: focalOf(layout) / scale, y: (layout.centre - layout.height / 2) / scale };
}

/** The margin a name keeps from the window's edges, and the narrowest it is set. */
const EDGE = 12;
const NARROWEST = 180;

/** Where a name stands under a slab: beneath the part of its lower edge that is in sight. */
export function underneath(quad: Quad, window_: { width: number; height: number }) {
  const [, , right, left] = quad;
  const from = Math.max(EDGE, left.x);
  const to = Math.min(window_.width - EDGE, right.x);
  const width = Math.round(Math.max(NARROWEST, to - from));
  const x = Math.min(Math.max(EDGE, (from + to - width) / 2), window_.width - width - EDGE);
  // The edge of a turned slab slants: the name clears its lower end.
  const at = (point: number) => left.y + ((right.y - left.y) * (point - left.x)) / Math.max(1, right.x - left.x);
  const inSight = [from, Math.max(from, to)].map((point) => at(Math.min(Math.max(point, left.x), right.x)));
  const y = Math.min(Math.max(...inSight) + 8, window_.height - 44);
  return { x: Math.round(x), y: Math.round(y), width };
}
