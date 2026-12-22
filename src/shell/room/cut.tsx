"use client";

// Cut the pattern (DESIGN.md, Effects): shears run along the dashed line, the piece comes
// free, folds twice, and slips into the button. The prompt is on the clipboard before the
// first frame of it; nothing waits for it, and it takes no pointer events. It stands in
// the top layer, above the sheet.

import { Scissors } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "../../motion";

export type CutOf = {
  /** What the shears run around, as it is painted now. */
  around: DOMRect;
  /** The button the piece slips into. */
  into: HTMLElement;
  seconds: number;
};

const CORNERS = ["top left", "top right", "bottom left", "bottom right"] as const;

export function Cut({ around, into, seconds, onDone }: CutOf & { onDone: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const { left, top, width, height } = around;
  const done = useRef(onDone);
  useLayoutEffect(() => void (done.current = onDone));

  useEffect(() => {
    const { left, top, width, height } = around;
    const root = layer.current!;
    root.showPopover?.();
    const path = root.querySelector<SVGPathElement>(".cut-seam")!;
    const free = root.querySelector<SVGPathElement>(".cut-free")!;
    const shears = root.querySelector<HTMLElement>(".cut-shears")!;
    const piece = root.querySelector<HTMLElement>(".cut-piece")!;
    const length = path.getTotalLength();
    const target = into.getBoundingClientRect();
    const run = { at: 0 };

    const whole = gsap.timeline({ onComplete: () => done.current() });
    gsap.set(free, { strokeDasharray: length, strokeDashoffset: length });
    gsap.set(piece, { opacity: 0 });
    // The shears go round, and the line behind them is cut.
    whole.to(run, {
      at: 1,
      duration: seconds * 0.5,
      ease: "shears",
      onUpdate: () => {
        const here = path.getPointAtLength(run.at * length);
        const next = path.getPointAtLength(Math.min(run.at * length + 2, length));
        const turn = (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
        // The blades open and close as they go.
        const bite = Math.sin(run.at * length * 0.12) * 9;
        shears.style.transform = `translate(${here.x}px, ${here.y}px) rotate(${turn + bite}deg)`;
        free.style.strokeDashoffset = String(length * (1 - run.at));
      },
    });
    // The piece comes free, folds in two and in two again, and slips into the button.
    whole.set(piece, { opacity: 1 }, seconds * 0.5);
    whole.set([free, path, shears], { opacity: 0 }, seconds * 0.52);
    whole.fromTo(piece, { scale: 1 }, { scale: 0.96, duration: seconds * 0.08, ease: "settle" }, seconds * 0.5);
    whole.to(piece.querySelectorAll(".flap-top"), { rotationX: -180, duration: seconds * 0.16, ease: "shears" }, seconds * 0.56);
    whole.to(piece.querySelector(".column-right"), { rotationY: -180, duration: seconds * 0.14, ease: "shears" }, seconds * 0.7);
    // What is left is the lower left quarter: its middle goes to the button's.
    const to = {
      x: target.left + target.width / 2 - (left + width / 4),
      y: target.top + target.height / 2 - (top + (height * 3) / 4),
    };
    whole.to(
      piece,
      { ...to, scale: Math.min(1, (target.width / width) * 1.2), transformOrigin: "25% 75%", duration: seconds * 0.16, ease: "gather" },
      seconds * 0.84,
    );
    whole.to(piece, { opacity: 0, duration: seconds * 0.06 }, seconds * 0.95);
    whole.fromTo(into, { scale: 1.08 }, { scale: 1, duration: seconds * 0.3, ease: "settle", clearProps: "scale" }, seconds);

    return () => {
      whole.kill();
      gsap.set(into, { clearProps: "scale" });
    };
  }, [around, into, seconds]);

  // The line runs just inside the edge, from the top left, clockwise.
  const inset = 6;
  const outline = `M${left + inset} ${top + inset}H${left + width - inset}V${top + height - inset}H${left + inset}Z`;
  return (
    <div ref={layer} className="cut" popover="manual" aria-hidden="true">
      <svg className="cut-lines">
        <path className="cut-seam" d={outline} />
        <path className="cut-free" d={outline} />
      </svg>
      <span className="cut-shears">
        <Scissors size={24} />
      </span>
      <div className="cut-piece" style={{ left, top, width, height }}>
        {["left", "right"].map((column) => (
          <div key={column} className={`cut-column column-${column}`}>
            {CORNERS.filter((corner) => corner.endsWith(column)).map((corner) => (
              <span key={corner} className={`flap flap-${corner.split(" ")[0]}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
