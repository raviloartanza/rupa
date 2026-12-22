// Where the page paints a box, as a matrix. The DOM panels stay the one place that says
// where things are and how they move; the scene reads them back through this, so its
// cloth and metal are exactly over them whatever is moving them.
import { Matrix4 } from "three";

/** The computed styles of a box that move it, and its place in the box around it. */
export type Box = {
  left: number;
  top: number;
  origin: string;
  translate: string;
  rotate: string;
  scale: string;
  transform: string;
};

const numbers = (value: string) => (value === "none" ? [] : (value.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number));
const step = new Matrix4();

/** Puts a box inside the matrix of the box around it, and returns that matrix. */
export function compose(matrix: Matrix4, box: Box) {
  const [x = 0, y = 0] = numbers(box.origin);
  const [moveX = 0, moveY = 0] = numbers(box.translate);
  const [turn = 0] = numbers(box.rotate);
  const [scaleX = 1, scaleY = scaleX] = numbers(box.scale);
  matrix.multiply(step.makeTranslation(box.left + x + moveX, box.top + y + moveY, 0));
  if (turn) matrix.multiply(step.makeRotationZ((turn * Math.PI) / 180));
  if (scaleX !== 1 || scaleY !== 1) matrix.multiply(step.makeScale(scaleX, scaleY, 1));
  const values = numbers(box.transform.replace("matrix3d", "").replace("matrix", ""));
  if (values.length === 6) {
    const [a, b, c, d, e, f] = values;
    matrix.multiply(step.set(a, c, 0, e, b, d, 0, f, 0, 0, 1, 0, 0, 0, 0, 1));
  } else if (values.length === 16) matrix.multiply(step.fromArray(values));
  return matrix.multiply(step.makeTranslation(-x, -y, 0));
}

const flip = new Matrix4().makeScale(1, -1, 1);

/** The same movement in the scene, where y runs up: as CSS painted it, mirrored both ways. */
export const toWorld = (matrix: Matrix4) => matrix.premultiply(flip).multiply(flip);
