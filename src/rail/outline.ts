// The outline of the rail and the hanger: the one drawing both the chalk lines and the
// metal are made from, so that nothing jumps when one takes the other's place.
//
// The unit is a hundredth of a panel's width. The origin is the middle of the rail where
// a hook rests on it; x runs right and y runs down.

export type Segment =
  | ["M", number, number]
  | ["L", number, number]
  | ["C", number, number, number, number, number, number];

export const RAIL = { radius: 2.2 };

export const HANGER = {
  /** From its open tip behind the rail, over the top, and down to the neck. */
  hook: [
    ["M", -3.6, 1.8],
    ["C", -4.6, -2.2, -2.6, -4.6, 0, -4.6],
    ["C", 2.6, -4.6, 4.2, -2.8, 4, -0.4],
    ["C", 3.8, 2.4, 0, 2.8, 0, 5.2],
    ["L", 0, 7],
  ],
  /** The two shoulders, from tip to tip over the neck. */
  shoulders: [
    ["M", -34, 13.2],
    ["C", -34, 11.8, -33, 11.5, -31, 11.2],
    ["C", -21, 10, -10, 8.4, 0, 7],
    ["C", 10, 8.4, 21, 10, 31, 11.2],
    ["C", 33, 11.5, 34, 11.8, 34, 13.2],
  ],
  bar: [
    ["M", -34, 13.2],
    ["L", 34, 13.2],
  ],
} satisfies Record<string, Segment[]>;

/**
 * How far towards the visitor each point of the hook stands, one number for each pair of
 * numbers above: the drawing is flat, but in metal the hook starts behind the rail, goes
 * over it, and comes down in front.
 */
export const HOOK_DEPTH = [[-3.4], [-3.4, -1.6, 0], [1.8, 3.4, 3.4], [3.6, 2.6, 0], [0]];

/** The two clips under the bar, each a rectangle around its middle x. */
export const CLIPS = [
  { x: -26, y: 12, width: 5, height: 5.6 },
  { x: 26, y: 12, width: 5, height: 5.6 },
];

/** The box a hanger is drawn in as left, top, width, height, and where the cloth begins. */
export const HANGER_BOX = { view: [-36, -6, 72, 25] as const, drop: 15 };

/** Segments as the `d` of an SVG path, at a scale. */
export const toPath = (segments: readonly Segment[], scale = 1) =>
  segments.map(([command, ...numbers]) => command + numbers.map((number) => Math.round(number * scale * 100) / 100).join(" ")).join("");
