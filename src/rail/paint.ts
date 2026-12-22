// The face of a panel's cloth, painted from the panel itself: its boxes, its colours, its
// words, and its still, laid out as the stylesheet laid them out. So the cloth of the
// scene is the panel that hangs in the page, and no size is written down twice.
import { linesOf, stretchKeyword } from "./cloth";

export type Face = {
  canvas: HTMLCanvasElement;
  /** Room around the cloth, for what reaches past it, in CSS pixels. */
  pad: number;
  width: number;
  height: number;
  /** Where the still is, as left, top, right, bottom in shares of the canvas. */
  still: [number, number, number, number];
};

type Colour = (name: "calico" | "line" | "ink" | "ink-soft" | "chalk" | "black") => string;

/** The place of an element in the box of the cloth, whatever is moving the panel. */
function placeIn(element: HTMLElement, cloth: HTMLElement) {
  let x = cloth.clientLeft;
  let y = cloth.clientTop;
  for (let at: HTMLElement | null = element; at && at !== cloth; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

const px = (value: string) => parseFloat(value) || 0;

/** The words an element holds itself, without those of the elements inside it. */
const ownText = (element: Element) =>
  [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join("")
    .trim();

function write(context: CanvasRenderingContext2D, element: HTMLElement, cloth: HTMLElement) {
  const words = ownText(element).split(/\s+/);
  const style = getComputedStyle(element);
  const box = placeIn(element, cloth);
  const [keyword] = stretchKeyword(px(style.fontStretch));
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fontStretch = keyword;
  context.fillStyle = style.color;
  context.textBaseline = "alphabetic";

  // The tag has its cross before the word, which leaves the word less of the box.
  const before = element.querySelector("svg") ? px(style.paddingLeft) + px(style.columnGap) + 14 : px(style.paddingLeft);
  const room = box.width - before - px(style.paddingRight);
  const leading = px(style.lineHeight) || px(style.fontSize) * 1.2;
  const count = Math.round((box.height - px(style.paddingTop) - px(style.paddingBottom)) / leading);
  const lines = linesOf(words, room, count, (text) => context.measureText(text).width);
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText("Hg");
  const top = box.y + (box.height - leading * lines.length) / 2;
  lines.forEach((line, i) => {
    const measured = context.measureText(line).width;
    // A canvas knows only the named widths of a face; the rest of the way is a stretch.
    // One of several lines is only ever drawn in: it need not fill the box.
    const fit = measured ? Math.min(Math.max(room / measured, 0.8), lines.length === 1 ? 1.25 : 1) : 1;
    const left = box.x + before + (lines.length > 1 && style.textAlign === "center" ? (room - measured * fit) / 2 : 0);
    context.save();
    context.translate(left, top + i * leading + (leading - ascent - descent) / 2 + ascent);
    context.scale(fit, 1);
    context.fillText(line, 0, 0);
    context.restore();
  });
}

/** The weave of the cloth: a thread each way every 3 px. */
function weave(context: CanvasRenderingContext2D, ink: string, width: number, height: number) {
  context.save();
  context.globalAlpha = 0.04;
  context.fillStyle = ink;
  for (let y = 0; y < height; y += 3) context.fillRect(0, y, width, 1);
  for (let x = 0; x < width; x += 3) context.fillRect(x, 0, 1, height);
  context.restore();
}

/** The pattern pieces chalked on a theme still to come. */
function marks(context: CanvasRenderingContext2D, svg: SVGSVGElement, colour: string, left: number, top: number) {
  context.save();
  context.translate(left, top);
  context.strokeStyle = colour;
  context.lineWidth = 1;
  // As .pattern-marks has it; its computed opacity is 0 while the scene stands in.
  context.globalAlpha = 0.5;
  for (const path of svg.querySelectorAll("path")) {
    const drawn = new Path2D();
    drawn.addPath(new Path2D(path.getAttribute("d")!), path.getCTM()!);
    context.setLineDash(px(getComputedStyle(path).strokeDasharray) ? [7, 5] : []);
    context.stroke(drawn);
  }
  context.restore();
}

/** The tag of a panel the visitor has a fitting of. */
function tag(context: CanvasRenderingContext2D, element: HTMLElement, cloth: HTMLElement, colour: Colour) {
  const box = placeIn(element, cloth);
  context.fillStyle = colour("chalk");
  context.beginPath();
  context.roundRect(box.x, box.y, box.width, box.height, 2);
  context.fill();
  const size = 14;
  const x = box.x + px(getComputedStyle(element).paddingLeft);
  const y = box.y + (box.height - size) / 2;
  context.save();
  context.translate(x, y);
  context.scale(size / 16, size / 16);
  context.strokeStyle = colour("black");
  context.lineWidth = 1.75;
  context.lineCap = "round";
  context.stroke(new Path2D("M3 3.5 13 12.5M12.5 3 3.5 13"));
  context.restore();
}

export function paintFace(cloth: HTMLElement, ratio: number, colour: Colour): Face {
  const width = cloth.offsetWidth;
  const height = cloth.offsetHeight;
  const pad = Math.ceil(width * 0.05);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((width + 2 * pad) * ratio);
  canvas.height = Math.round((height + 2 * pad) * ratio);
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.textRendering = "geometricPrecision";
  context.scale(canvas.width / (width + 2 * pad), canvas.height / (height + 2 * pad));
  context.translate(pad, pad);

  context.save();
  context.beginPath();
  context.roundRect(0, 0, width, height, 2);
  context.clip();
  context.fillStyle = colour("calico");
  context.fillRect(0, 0, width, height);
  weave(context, colour("ink"), width, height);
  context.strokeStyle = colour("line");
  context.lineWidth = 2;
  context.strokeRect(0, 0, width, height);
  context.restore();

  let still: Face["still"] = [0, 0, 0, 0];
  const image = cloth.querySelector("img");
  if (image) {
    const box = placeIn(image.parentElement!, cloth);
    still = [box.x + pad, box.y + pad, box.x + box.width + pad, box.y + box.height + pad].map(
      (value, i) => value / (i % 2 ? height + 2 * pad : width + 2 * pad),
    ) as Face["still"];
    if (image.complete && image.naturalWidth) {
      // object-fit: cover, object-position: top. Drawn larger and clipped, as only the
      // picture's shape is certain: its natural size is divided by the srcset's density,
      // and a source rectangle would not be.
      const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
      const drawn = { width: image.naturalWidth * scale, height: image.naturalHeight * scale };
      context.save();
      context.beginPath();
      context.rect(box.x, box.y, box.width, box.height);
      context.clip();
      context.drawImage(image, box.x + (box.width - drawn.width) / 2, box.y, drawn.width, drawn.height);
      context.restore();
    }
  }
  const svg = cloth.querySelector<SVGSVGElement>(".pattern-marks");
  if (svg) marks(context, svg, colour("ink-soft"), cloth.clientLeft, cloth.clientTop);

  for (const element of cloth.querySelectorAll<HTMLElement>("p, span")) {
    if (element.closest(".stitch") || !element.offsetParent) continue;
    if (element.classList.contains("altered")) tag(context, element, cloth, colour);
    if (ownText(element)) write(context, element, cloth);
  }
  return { canvas, pad, width, height, still };
}
