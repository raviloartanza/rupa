// The hanger in metal, made from the outline the chalk drawing is made from, so that
// nothing jumps when one takes the other's place. Units are those of the outline; y runs
// up, as the scene has it, and z towards the visitor.
//
// Besides its place, each vertex says how far it stands off the middle of its rod (`off`),
// by which the rod is thinned to a chalk line while it is still a drawing.
import { BufferAttribute, type BufferGeometry, CubicBezierCurve3, CurvePath, LineCurve3, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CLIPS, HANGER, HOOK_DEPTH, type Segment } from "./outline";

/** The radius of the steel the rail's furniture is bent from. */
export const TUBE = { hook: 0.76, shoulders: 0.74, bar: 0.6 };

function curveOf(segments: readonly Segment[], depth?: readonly number[][]) {
  const path = new CurvePath<Vector3>();
  let from = new Vector3();
  segments.forEach(([command, ...numbers], i) => {
    const points = Array.from({ length: numbers.length / 2 }, (_, k) => new Vector3(numbers[k * 2], -numbers[k * 2 + 1], depth?.[i][k] ?? 0));
    if (command === "L") path.add(new LineCurve3(from, points[0]));
    if (command === "C") path.add(new CubicBezierCurve3(from, points[0], points[1], points[2]));
    from = points[points.length - 1];
  });
  return path;
}

export const hangerCurves = () => ({
  hook: curveOf(HANGER.hook, HOOK_DEPTH),
  shoulders: curveOf(HANGER.shoulders),
  bar: curveOf(HANGER.bar),
});

/** A part ready to be merged with the others: no index, no texture, and its `off`. */
function loose(geometry: BufferGeometry, radius: number) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  if (part !== geometry) geometry.dispose();
  const normal = part.getAttribute("normal");
  const off = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) off.set([normal.getX(i) * radius, normal.getY(i) * radius, normal.getZ(i) * radius], i * 3);
  part.setAttribute("off", new BufferAttribute(off, 3));
  part.deleteAttribute("uv");
  return part;
}

/** A tube along a curve, closed by a ball at each end. */
function rod(curve: CurvePath<Vector3>, radius: number, steps: number) {
  const ends = [0, 1].map((at) => {
    const end = curve.getPointAt(at);
    return new SphereGeometry(radius, 10, 6).translate(end.x, end.y, end.z);
  });
  return [new TubeGeometry(curve, steps, radius, 10), ...ends].map((part) => loose(part, radius));
}

/** The whole hanger as one geometry, so that every hanger is drawn at once. */
export function hangerGeometry() {
  const { hook, shoulders, bar } = hangerCurves();
  const parts = [...rod(hook, TUBE.hook, 64), ...rod(shoulders, TUBE.shoulders, 48), ...rod(bar, TUBE.bar, 8)];
  // The clips that grip the cloth, in front of it, with the pin across each. They are
  // not rods, so they keep their size while drawn.
  for (const clip of CLIPS) {
    parts.push(
      loose(new RoundedBoxGeometry(clip.width, clip.height, 2.6, 3, 1.2).translate(clip.x, -(clip.y + clip.height / 2), 0.6), 0),
      loose(new RoundedBoxGeometry(clip.width - 1.4, 0.7, 0.8, 1, 0.3).translate(clip.x, -(clip.y + 1.9), 2), 0),
    );
  }
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}
