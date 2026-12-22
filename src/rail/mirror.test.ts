import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { compose, toWorld, type Box } from "./mirror";

const still: Box = { left: 0, top: 0, origin: "0px 0px", translate: "none", rotate: "none", scale: "none", transform: "none" };
const box = (styles: Partial<Box>): Box => ({ ...still, ...styles });
/** Where a point of the innermost box is painted, in CSS pixels. */
function at(chain: Box[], x: number, y: number) {
  const matrix = new Matrix4();
  for (const link of chain) compose(matrix, link);
  const point = new Vector3(x, y, 0).applyMatrix4(matrix);
  return [Math.round(point.x * 100) / 100, Math.round(point.y * 100) / 100];
}

describe("the mirror of what CSS paints", () => {
  it("adds up the places of one box inside another", () => {
    expect(at([box({ left: 10, top: 20 }), box({ left: 1, top: 2 })], 5, 5)).toEqual([16, 27]);
  });

  it("turns about the origin, clockwise as CSS does", () => {
    expect(at([box({ origin: "10px 0px", rotate: "90deg" })], 10, 10)).toEqual([0, 0]);
    expect(at([box({ origin: "10px 0px", transform: "matrix(0, 1, -1, 0, 0, 0)" })], 10, 10)).toEqual([0, 0]);
  });

  it("applies translate, rotate, scale, and transform in the order CSS does", () => {
    const link = box({ translate: "100px 0px", rotate: "90deg", scale: "2", transform: "matrix(1, 0, 0, 1, 5, 0)" });
    // 5 more to the right before it is doubled and turned, then moved across.
    expect(at([link], 0, 0)).toEqual([100, 10]);
    expect(at([box({ scale: "2 3" })], 1, 1)).toEqual([2, 3]);
    expect(at([box({ translate: "7px" })], 1, 1)).toEqual([8, 1]);
  });

  it("reads a matrix3d with perspective, as a hanger turning about its hook has", () => {
    const turned = "matrix3d(0.984808, 0, -0.173648, 0.000124, 0, 1, 0, 0, 0.173648, 0, 0.984808, -0.000703, 0, 0, 0, 1)";
    const [x] = at([box({ transform: turned })], 150, 0);
    // The far edge is further off, so it is painted a little nearer the middle.
    expect(x).toBeLessThan(150 * 0.985);
    expect(x).toBeGreaterThan(140);
  });

  it("stands the same picture on a floor whose y runs up", () => {
    const matrix = toWorld(compose(new Matrix4(), box({ left: 10, top: 20, rotate: "90deg" })));
    const point = new Vector3(5, -0, 0).applyMatrix4(matrix);
    expect([Math.round(point.x), Math.round(point.y)]).toEqual([10, -25]);
    expect(matrix.determinant()).toBeGreaterThan(0);
  });
});
