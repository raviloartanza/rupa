// Lays the thread through the steps and ties it to the scroll.
import { NEEDLE_LEAD } from "../../motion";
import { lengthTo, sewnAt, threadPath, type Point, type Sample } from "./thread";

/** Where the needle is kept, down the window. */
const HEIGHT = 0.62;
const SAMPLES = 240;

export function sewSeam(seam: SVGSVGElement, { reduced }: { reduced: boolean }) {
  const section = seam.parentElement!;
  const gone = new AbortController();
  const [reveal, thread, lead] = ["reveal", "thread", "lead"].map((part) => seam.querySelector<SVGPathElement>(`.seam-${part}`)!);
  const needle = seam.querySelector<SVGGElement>(".seam-needle")!;
  const drawings = [...section.querySelectorAll<HTMLElement>(".step-drawing")];
  let samples: Sample[] = [];
  let total = 0;
  let boxes: { top: number; height: number }[] = [];
  let frame = 0;

  /** Below the laptop the thread runs down the left edge; on it, through each drawing. */
  function lay() {
    const origin = section.getBoundingClientRect();
    // The page is kept, unshown, while the visitor is on another: there is nothing to lay.
    if (!origin.width) return void (total = 0);
    const width = origin.width;
    const heading = section.querySelector("h2")!.getBoundingClientRect();
    const narrow = window.innerWidth < 1024;
    boxes = drawings.map((drawing) => {
      const { top, height } = drawing.getBoundingClientRect();
      return { top: top - origin.top, height };
    });
    // In the margin that is left for it, clear of the words even where it bows.
    const edge = parseFloat(getComputedStyle(section).paddingLeft) - 22;
    const stops: Point[] = drawings.flatMap((drawing, i) => {
      const { left, width } = drawing.getBoundingClientRect();
      const { top, height } = boxes[i];
      const x = left - origin.left + width / 2;
      return narrow
        ? [{ x: edge, y: top }, { x: edge + 7, y: top + height / 2 }, { x: edge, y: top + height }]
        : [{ x, y: top }, { x, y: top + height }];
    });
    const start = { x: narrow ? edge : width / 2, y: heading.bottom - origin.top + 12 };
    const end = { x: narrow ? edge : width / 2, y: origin.height - 40 };
    const d = threadPath(start, stops, end);
    for (const path of [reveal, thread, lead]) path.setAttribute("d", d);
    total = thread.getTotalLength();
    samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const at = (total * i) / SAMPLES;
      return { at, y: thread.getPointAtLength(at).y };
    });
    draw();
  }

  function draw() {
    frame = 0;
    if (reduced || !total) return;
    const origin = section.getBoundingClientRect();
    // Near the foot of the page the needle runs on, so that the last step is finished.
    const left = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
    const height = window.innerHeight * HEIGHT - origin.top + Math.max(0, window.innerHeight * (1 - HEIGHT) - left);
    const reached = lengthTo(samples, height);
    const stitched = reached >= total ? total : Math.max(0, reached - NEEDLE_LEAD);
    reveal.style.strokeDasharray = `${stitched} ${total}`;
    lead.style.strokeDasharray = `0 ${stitched} ${reached - stitched} ${total}`;
    const tip = thread.getPointAtLength(reached);
    const behind = thread.getPointAtLength(Math.max(reached - 2, 0));
    const turn = reached > 2 ? (Math.atan2(tip.y - behind.y, tip.x - behind.x) * 180) / Math.PI : 90;
    needle.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${turn})`);
    drawings.forEach((drawing, i) => drawing.style.setProperty("--joined", sewnAt(tip.y, boxes[i]).toFixed(3)));
  }

  const later = () => void (frame ||= requestAnimationFrame(draw));
  const sized = new ResizeObserver(lay);
  sized.observe(section);
  if (!reduced) window.addEventListener("scroll", later, { signal: gone.signal, passive: true });
  seam.dataset.laid = reduced ? "whole" : "sewing";

  return () => {
    gone.abort();
    sized.disconnect();
    cancelAnimationFrame(frame);
    delete seam.dataset.laid;
    reveal.style.strokeDasharray = lead.style.strokeDasharray = "";
    needle.removeAttribute("transform");
    for (const drawing of drawings) drawing.style.removeProperty("--joined");
  };
}
