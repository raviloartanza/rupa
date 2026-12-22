// The curtain (DESIGN.md, Effects): two halves of loden stand closed over the frame and
// draw aside in folds. A pleat moves and narrows, nothing is repainted: the folds gather
// at the outer edge, the hem trailing, and the whole bunch leaves the frame.
import { gsap } from "../../motion";

/** How narrow a pleat is once gathered, as a share of its width. */
const GATHERED = 0.2;

function halvesOf(curtain: HTMLElement) {
  return [...curtain.querySelectorAll<HTMLElement>(".curtain-half")].map((half) => {
    // Pleats are numbered from the outer edge; the right half stands mirrored.
    const pleats = [...half.querySelectorAll<HTMLElement>(".pleat")];
    const towards = half.dataset.side === "right" ? 1 : -1;
    return { half, pleats, towards, folds: half.querySelectorAll<HTMLElement>(".pleat-fold") };
  });
}

/** Draws the curtain aside in so many seconds. Returns the movement, which can be stopped. */
export function drawAside(curtain: HTMLElement, seconds: number) {
  const whole = gsap.timeline({ onComplete: () => void (curtain.dataset.drawn = "") });
  curtain.dataset.drawing = "";
  for (const { half, pleats, towards, folds } of halvesOf(curtain)) {
    const width = pleats[0].offsetWidth;
    const bunch = pleats.length * width * GATHERED;
    // The pleats at the middle are pulled first and push the folds together.
    const each = (seconds * 0.22) / Math.max(pleats.length - 1, 1);
    whole.to(
      pleats,
      {
        x: (i: number) => towards * i * width * (1 - GATHERED),
        scaleX: GATHERED,
        duration: seconds * 0.7,
        ease: "shears",
        stagger: { each, from: "end" },
        overwrite: "auto",
      },
      0,
    );
    whole.to(folds, { opacity: 1, duration: seconds * 0.7, ease: "shears", overwrite: "auto" }, 0);
    whole.to(half, { x: towards * (bunch + 4), duration: seconds * 0.4, ease: "gather", overwrite: "auto" }, seconds * 0.6);
    // Weight: the hem trails behind and settles.
    whole.to(half, { skewX: -towards * 4, duration: seconds * 0.4, ease: "gather" }, 0);
    whole.to(half, { skewX: 0, duration: seconds * 0.6, ease: "settle" }, seconds * 0.4);
  }
  return whole;
}

/** Closes it again, from wherever it is. */
export function drawClosed(curtain: HTMLElement, seconds: number) {
  delete curtain.dataset.drawn;
  const whole = gsap.timeline({ onComplete: () => void delete curtain.dataset.drawing });
  for (const { half, pleats, folds } of halvesOf(curtain)) {
    whole.to(half, { x: 0, skewX: 0, duration: seconds, ease: "settle", overwrite: "auto" }, 0);
    whole.to(pleats, { x: 0, scaleX: 1, duration: seconds, ease: "settle", overwrite: "auto" }, 0);
    whole.to(folds, { opacity: 0, duration: seconds, ease: "settle", overwrite: "auto" }, 0);
  }
  return whole;
}
