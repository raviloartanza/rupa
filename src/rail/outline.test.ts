import { describe, expect, it } from "vitest";
import { CLIPS, HANGER, HANGER_BOX, RAIL, toPath } from "./outline";

/** Every point a path touches, control points included. */
const points = (d: string) => {
  const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return numbers.flatMap((value, index) => (index % 2 ? [] : [[value, numbers[index + 1]]]));
};

describe("the outline of the rail and the hanger", () => {
  it("writes its segments as an SVG path", () => {
    expect(toPath([["M", 0, 1], ["L", 2, 3], ["C", 1, 2, 3, 4, 5, 6]])).toBe("M0 1L2 3C1 2 3 4 5 6");
    expect(toPath([["M", 1, 2], ["L", 3, 4]], 2)).toBe("M2 4L6 8");
  });

  it("hooks over the rail at the origin", () => {
    const hook = points(toPath(HANGER.hook));
    expect(Math.min(...hook.map(([, y]) => y))).toBeLessThan(-RAIL.radius);
    expect(hook[0][0]).toBeLessThan(0);
  });

  it("is as wide on the left as on the right below the hook", () => {
    for (const part of [HANGER.shoulders, HANGER.bar]) {
      const xs = points(toPath(part)).map(([x]) => x);
      expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs));
    }
    expect(CLIPS.map(({ x }) => x)).toEqual([-CLIPS[1].x, CLIPS[1].x]);
  });

  it("stands inside the box it is drawn in, and its clips grip the cloth", () => {
    const [left, top, width, height] = HANGER_BOX.view;
    for (const part of Object.values(HANGER)) {
      for (const [x, y] of points(toPath(part))) {
        expect(x).toBeGreaterThanOrEqual(left);
        expect(x).toBeLessThanOrEqual(left + width);
        expect(y).toBeGreaterThanOrEqual(top);
        expect(y).toBeLessThanOrEqual(top + height);
      }
    }
    for (const clip of CLIPS) {
      expect(clip.y).toBeLessThan(HANGER_BOX.drop);
      expect(clip.y + clip.height).toBeGreaterThan(HANGER_BOX.drop);
    }
  });
});
