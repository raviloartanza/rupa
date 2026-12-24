// The geometry of a shape that grows and moves without its contents being stretched: a box
// is moved and clipped to look as another, and the movement runs both back to the box.

/** A box on the screen. */
export type Box = { x: number; y: number; width: number; height: number };

/** What a box wears: moved by so much, and cut by so much at its right and its foot. */
export type Pose = { x: number; y: number; right: number; bottom: number };

/** How far outside its box a shape is still drawn, which is where its shadow is. */
const ROOM = 64;

/** An edge that is not cut stands this far out, so that the shadow is seen along it. */
const edge = (cut: number) => (cut > 0 ? cut : -ROOM);

/** What `box` wears to look as `shape` does. It cannot show more than its own size. */
export const poseOf = (box: Box, shape: Box): Pose => ({
  x: shape.x - box.x,
  y: shape.y - box.y,
  right: edge(box.width - shape.width),
  bottom: edge(box.height - shape.height),
});

/** The shape a box shows in a pose. */
export const shownBy = (box: Box, pose: Pose): Box => ({
  x: box.x + pose.x,
  y: box.y + pose.y,
  width: box.width - Math.max(0, pose.right),
  height: box.height - Math.max(0, pose.bottom),
});

/** The pose so far of the way from one to another, as the browser mixes the two. */
export const between = (from: Pose, to: Pose, at: number): Pose => ({
  x: from.x + (to.x - from.x) * at,
  y: from.y + (to.y - from.y) * at,
  right: from.right + (to.right - from.right) * at,
  bottom: from.bottom + (to.bottom - from.bottom) * at,
});

/** The pose as the two properties that make it, with the corners of the box. */
export const frameOf = ({ x, y, right, bottom }: Pose, radius: string) => ({
  translate: `${x}px ${y}px`,
  clipPath: `inset(${-ROOM}px ${right}px ${bottom}px ${-ROOM}px round ${radius})`,
});
