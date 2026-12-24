import { describe, expect, it } from "vitest";
import { between, frameOf, poseOf, shownBy } from "./shape";

const button = { x: 300, y: 30, width: 90, height: 44 };
const menu = { x: 210, y: 90, width: 264, height: 280 };

describe("a box worn as another shape", () => {
  it("is moved to the shape's corner and cut to its size", () => {
    expect(shownBy(menu, poseOf(menu, button))).toEqual(button);
  });

  it("is itself where the shape is its own box", () => {
    expect(shownBy(menu, poseOf(menu, menu))).toEqual(menu);
  });

  it("cuts nothing where the shape is the larger, which the box cannot show", () => {
    const small = { x: 0, y: 0, width: 100, height: 100 };
    expect(shownBy(small, poseOf(small, menu))).toEqual({ x: 210, y: 90, width: 100, height: 100 });
  });

  it("is half way in shape as in place half way through", () => {
    const half = shownBy(menu, between(poseOf(menu, menu), poseOf(menu, button), 0.5));
    expect(half.x).toBe(255);
    expect(half.y).toBe(60);
    // The edge that is not cut at one end starts outside the box, where the shadow is.
    expect(half.width).toBeLessThan(menu.width);
    expect(half.width).toBeGreaterThan(button.width);
  });

  it("is made by a translation and a clip that lets the shadow out where nothing is cut", () => {
    expect(frameOf(poseOf(menu, menu), "20px")).toEqual({ translate: "0px 0px", clipPath: "inset(-64px -64px -64px -64px round 20px)" });
    expect(frameOf(poseOf(menu, button), "20px")).toEqual({ translate: "90px -60px", clipPath: "inset(-64px 174px 236px -64px round 20px)" });
  });
});
