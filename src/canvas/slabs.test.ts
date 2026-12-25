import { describe, expect, it } from "vitest";
import { gather } from "./gather";
import { layoutFor } from "./layout";
import { bend, focalOf, type Quad } from "./projection";
import { crossing, poseSlabs, presenceOf, type Standing } from "./slabs";

/** A slab standing still at its place, lit and at rest. */
function standing(at: { x: number; y: number }, theme: number): Standing {
  const now = { ...at, depth: 0, dim: 1 };
  return {
    key: String(theme),
    theme,
    room: undefined as unknown as Standing["room"],
    at,
    depth: 0,
    dim: 1,
    from: { ...now },
    t: 1,
    ghost: false,
    lit: 1,
    answer: 0,
    press: 0,
    flare: 0,
    sheen: -1,
    throwing: 1,
    aim: 1,
    now,
    pose: bend(0, 0, 1),
    quad: [at, at, at, at],
    middle: 0,
    far: 0,
    light: 1,
    seen: true,
  };
}

/** How far down the middle of an edge stands: a turned slab's corners stand unevenly. */
const middle = (quad: Quad, from: number, to: number) => (quad[from].y + quad[to].y) / 2;

describe("gathered slabs, as they are drawn", () => {
  // DESIGN.md, Gallery canvas: at least 48 px between rows, for a name under each.
  it("keeps the room between the rows, however many rows there are", () => {
    for (const [width, height] of [
      [390, 844],
      [360, 640],
      [820, 1180],
      [1440, 900],
    ]) {
      const layout = layoutFor(width, height);
      for (const count of [4, 6, 9, 15]) {
        const { offsets, zoom } = gather(count, layout);
        const slabs = offsets.map(standing);
        const focal = focalOf(layout);
        poseSlabs(slabs, {
          layout,
          view: { focal, distance: focal * zoom, width, centre: layout.centre },
          place: { x: 0, y: 0 },
          velocity: { x: 0, y: 0 },
          zoom,
          gathered: 1,
          reduced: false,
          dive: 0,
          target: null,
          pointed: null,
          tilt: { x: 0, y: 0 },
        });
        const rows = [...Map.groupBy(slabs, (slab) => Math.round(slab.at.y)).entries()].sort(([a], [b]) => a - b);
        for (let row = 0; row + 1 < rows.length; row++) {
          // Each panel against those straight above it: a name stands under its own panel.
          const gaps = rows[row + 1][1].flatMap((under) =>
            rows[row][1]
              .filter((over) => Math.abs(over.at.x - under.at.x) < layout.slab.width)
              .map((over) => middle(under.quad, 0, 1) - middle(over.quad, 3, 2)),
          );
          expect(Math.min(...gaps), `${count} at ${width}x${height}, under row ${row}`).toBeGreaterThanOrEqual(48);
        }
      }
    }
  });
});

// Turned as they are on the canvas, panels that cross on their way to the grid and back would be
// cut through one another by depth, along a slant.
describe("slabs between the canvas and the grid", () => {
  it("are drawn whole on the way, and left to depth at either end, where none crosses another", () => {
    expect([0, 0.01, 0.5, 0.99, 1].map(crossing)).toEqual([false, true, true, true, false]);
  });

  it("show a panel stood only for its box as it comes, not as a dark slab from the start", () => {
    const held = { key: "3:1" };
    const stood = { key: "line:3" };
    expect([0, 0.5, 1].map((line) => presenceOf(stood, true, line))).toEqual([0, 0.5, 1]);
    expect([0, 0.5, 1].map((line) => presenceOf(held, true, line))).toEqual([1, 1, 1]);
    // What the grid has no place for thins away.
    expect([0, 0.5, 1].map((line) => presenceOf(held, false, line))).toEqual([1, 0.5, 0]);
  });
});
