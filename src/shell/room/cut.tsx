"use client";

// Cut the pattern (DESIGN.md, Effects): shears run along the dashed line, the piece comes
// free, folds twice, and slips into the button. Beside an open sheet the piece is paper off
// the sheet; otherwise it is cut out of the room itself, the foot of alterations or what is
// around the button, and the cutting mat shows where it lay until it is in. The prompt is
// on the clipboard before the first frame of it; nothing waits for it, it takes no pointer
// events, and it stands in the top layer, above the sheet.

import { Scissors } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { DURATION, gsap } from "../../motion";

export type CutOf = {
  /** What the shears run around. */
  piece: HTMLElement;
  /** Paper left around it, in pixels. */
  margin: number;
  /** Cut out of the room, so that the piece looks as what it was; else a sheet of paper. */
  out: boolean;
  /** The button the piece slips into. */
  into: HTMLElement;
  seconds: number;
};

const CORNERS = ["top left", "top right", "bottom left", "bottom right"] as const;
const SVG = "http://www.w3.org/2000/svg";

/** A picture of an element: its markup and its styles, with nothing in it to press or to read. */
function pictureOf(element: HTMLElement): HTMLElement {
  const copy = element.cloneNode(true) as HTMLElement;
  const buttons = [...copy.querySelectorAll("button"), ...(copy.tagName === "BUTTON" ? [copy] : [])];
  let picture = copy;
  for (const button of buttons) {
    const still = document.createElement("span");
    for (const { name, value } of button.attributes) if (name !== "type" && !name.startsWith("aria-")) still.setAttribute(name, value);
    still.append(...button.childNodes);
    if (button === copy) picture = still;
    else button.replaceWith(still);
  }
  for (const each of picture.querySelectorAll("[role]")) each.removeAttribute("role");
  return picture;
}

/** Lays a picture of an element where it stands, inside a box whose corner is given. */
function lay(element: HTMLElement, corner: { x: number; y: number }) {
  const box = element.getBoundingClientRect();
  const picture = pictureOf(element);
  Object.assign(picture.style, {
    position: "absolute",
    left: `${box.x - corner.x}px`,
    top: `${box.y - corner.y}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: "0",
  });
  return picture;
}

export function Cut({ piece, margin, out, into, seconds, onDone }: CutOf & { onDone: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));

  // Measured once the page shows what was pressed, and before anything of this is painted.
  useLayoutEffect(() => {
    const root = layer.current!;
    root.showPopover?.();
    const [hole, paper, seam, free, shears, target] = [".cut-hole", ".cut-piece", ".cut-seam", ".cut-free", ".cut-shears", ".cut-target"].map(
      (part) => root.querySelector<HTMLElement & SVGPathElement>(part)!,
    );
    const box = piece.getBoundingClientRect();
    const left = Math.max(box.left - margin, 1);
    const top = Math.max(box.top - margin, 1);
    const width = Math.min(box.right + margin, window.innerWidth - 1) - left;
    const height = Math.min(box.bottom + margin, window.innerHeight - 1) - top;
    for (const element of [hole, paper]) {
      Object.assign(element.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    }
    // Just inside the edge, from the top left, clockwise.
    const inset = 3;
    const outline = `M${left + inset} ${top + inset}H${left + width - inset}V${top + height - inset}H${left + inset}Z`;
    for (const path of [seam, free]) path.setAttribute("d", outline);

    // Each quarter of the piece shows its quarter of what was cut.
    const made: Element[] = [];
    if (out) {
      paper.querySelectorAll<HTMLElement>(".cut-front").forEach((front) => {
        const whole = document.createElement("div");
        const column = front.closest(".column-right") ? 1 : 0;
        const row = front.closest(".flap-bottom") ? 1 : 0;
        Object.assign(whole.style, {
          position: "absolute",
          left: `${-column * (width / 2)}px`,
          top: `${-row * (height / 2)}px`,
          width: `${width}px`,
          height: `${height}px`,
        });
        whole.append(lay(piece, { x: left, y: top }));
        front.append(whole);
        made.push(whole);
      });
      // The button stays on the table, for the piece to go into.
      const button = lay(into, { x: 0, y: 0 });
      target.append(button);
      made.push(button);
    }

    const length = seam.getTotalLength();
    const goal = into.getBoundingClientRect();
    const run = { at: 0 };
    const whole = gsap.timeline({ onComplete: () => done.current() });
    gsap.set(free, { strokeDasharray: length, strokeDashoffset: length });
    gsap.set([paper, hole, target], { opacity: 0 });
    // The shears go round, and the line behind them is cut.
    whole.to(run, {
      at: 1,
      duration: seconds * 0.45,
      ease: "shears",
      onUpdate: () => {
        const here = seam.getPointAtLength(run.at * length);
        const next = seam.getPointAtLength(Math.min(run.at * length + 2, length));
        const turn = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
        // The blades open and close as they go.
        const bite = Math.sin(run.at * length * 0.09) * 12;
        shears.style.transform = `translate(${here.x}px, ${here.y}px) rotate(${turn + bite}deg)`;
        free.style.strokeDashoffset = String(length * (1 - run.at));
      },
    });
    // The piece comes free and is lifted, folds in two and in two again, and slips in.
    whole.set([paper, ...(out ? [hole, target] : [])], { opacity: 1 }, seconds * 0.45);
    whole.to([free, seam, shears], { opacity: 0, duration: seconds * 0.08 }, seconds * 0.45);
    whole.fromTo(paper, { y: 0, rotation: 0, scale: 1 }, { y: -10, rotation: -1.5, scale: 1.02, duration: seconds * 0.13, ease: "settle" }, seconds * 0.45);
    whole.to(paper.querySelectorAll(".flap-top"), { rotationX: -180, duration: seconds * 0.17, ease: "shears" }, seconds * 0.54);
    whole.to(paper.querySelector(".column-right"), { rotationY: -180, duration: seconds * 0.15, ease: "shears" }, seconds * 0.69);
    // What is left is the lower left quarter: its middle goes to the button's.
    whole.to(
      paper,
      {
        x: goal.left + goal.width / 2 - (left + width / 4),
        y: goal.top + goal.height / 2 - (top + (height * 3) / 4),
        rotation: 0,
        scale: Math.min(1, goal.height / (height / 2)) * 0.85,
        transformOrigin: "25% 75%",
        duration: seconds * 0.17,
        ease: "gather",
      },
      seconds * 0.83,
    );
    whole.to(paper, { opacity: 0, duration: seconds * 0.05 }, seconds * 0.96);
    const pressed = out ? target.firstElementChild : into;
    // Not before the piece is in: until then the button is its own size.
    whole.fromTo(pressed, { scale: 1.1 }, { scale: 1, duration: DURATION.small, ease: "settle", clearProps: "scale", immediateRender: false }, seconds);
    // The room closes over the place it was cut from.
    if (out) whole.to([hole, target], { opacity: 0, duration: DURATION.small, ease: "none" }, seconds + DURATION.small / 2);

    return () => {
      whole.kill();
      gsap.set([paper, ...paper.querySelectorAll(".flap-top, .column-right"), hole, target, free, seam, shears], { clearProps: "all" });
      gsap.set(into, { clearProps: "scale" });
      for (const each of made) each.remove();
    };
  }, [piece, margin, out, into, seconds]);

  return (
    <div ref={layer} className="cut" popover="manual" aria-hidden="true" inert>
      <div className="cut-hole" />
      <div className="cut-target" />
      <svg className="cut-lines" xmlns={SVG}>
        <path className="cut-seam" />
        <path className="cut-free" />
      </svg>
      <div className="cut-piece">
        {["left", "right"].map((column) => (
          <div key={column} className={`cut-column column-${column}`}>
            {CORNERS.filter((corner) => corner.endsWith(column)).map((corner) => (
              <span key={corner} className={`flap flap-${corner.split(" ")[0]}`}>
                <span className="cut-face cut-front" data-paper={out ? undefined : ""} />
                <span className="cut-face cut-back" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <span className="cut-shears">
        <Scissors size={32} />
      </span>
    </div>
  );
}
