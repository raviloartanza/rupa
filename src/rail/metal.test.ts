import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { hangerCurves, hangerGeometry, TUBE } from "./metal";
import { RAIL } from "./outline";

const samples = (curve: { getPoints(n: number): Vector3[] }) => curve.getPoints(200);

describe("the hanger in metal", () => {
  const { hook, shoulders, bar } = hangerCurves();

  it("is the outline of the drawing seen from the front", () => {
    // y runs up in the scene, and down in the outline.
    expect(samples(hook)[0].x).toBeCloseTo(-3.6);
    expect(samples(hook)[0].y).toBeCloseTo(-1.8);
    expect(samples(hook).at(-1)!.y).toBeCloseTo(-7);
    expect(samples(shoulders)[0].x).toBeCloseTo(-34);
    expect(samples(bar).at(-1)!.x).toBeCloseTo(34);
  });

  it("wraps its hook over the rail without passing through it", () => {
    for (const point of samples(hook)) expect(Math.hypot(point.y, point.z)).toBeGreaterThanOrEqual(RAIL.radius + TUBE.hook - 0.05);
  });

  it("starts behind the rail and comes down in front of it", () => {
    const points = samples(hook);
    expect(points[0].z).toBeLessThan(-RAIL.radius);
    expect(Math.max(...points.map((point) => point.z))).toBeGreaterThan(RAIL.radius);
    expect(points.at(-1)!.z).toBeCloseTo(0);
  });

  it("hangs its shoulders and bar flat", () => {
    for (const point of [...samples(shoulders), ...samples(bar)]) expect(point.z).toBeCloseTo(0);
  });
});

describe("the hanger's one geometry", () => {
  it("holds every part, and says how thick each is where it is", () => {
    const geometry = hangerGeometry();
    const off = geometry.getAttribute("off");
    expect(off.count).toBe(geometry.getAttribute("position").count);
    const thickest = Math.max(...Array.from({ length: off.count }, (_, i) => Math.hypot(off.getX(i), off.getY(i), off.getZ(i))));
    expect(thickest).toBeCloseTo(TUBE.hook);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.x).toBeCloseTo(-34 - TUBE.shoulders, 0);
  });
});
