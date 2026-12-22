// What changes over the frame (DESIGN.md, Effects): a chalk line runs once across it and
// the theme is new behind it, and a change of width is taken in or let out. Both are the
// browser's View Transitions, which hold the picture of the frame as it was; the frame is
// reached by message only and knows nothing of this.
import { CURVE, DURATION, PASS_PATIENCE } from "../../motion";

/** `chalk` for a change of setting, `resize` for one of width, `fade` under reduced motion. */
export type PassKind = "chalk" | "resize" | "fade";

/** The newest pass: an earlier one that is still running leaves the names to it. */
let newest = 0;
/** How many passes in a row the browser was too long holding the old picture. */
let late = 0;

const timing = () => ({ duration: DURATION.sheet * 1000, easing: `cubic-bezier(${CURVE.settle})` });

export function pass(kind: PassKind, box: HTMLElement, line: HTMLElement, change: () => void) {
  if (!document.startViewTransition) return change();
  // A device slow at it gets the change at once and the line over it: a setting that
  // shows late is worse than one that is not uncovered (PRD, NFR-02).
  if (kind === "chalk" && late >= 2) {
    change();
    line.animate(
      [
        { opacity: 1, translate: "0px 0px" },
        { opacity: 1, translate: `${box.offsetWidth}px 0px` },
      ],
      timing(),
    );
    return;
  }
  const root = document.documentElement;
  const mine = ++newest;
  const began = performance.now();
  root.dataset.pass = kind;
  box.style.viewTransitionName = "fitting";
  line.style.viewTransitionName = kind === "chalk" ? "chalk" : "";
  const transition = document.startViewTransition(async () => {
    change();
    // A message to the frame is a task of its own: it is in by the next, so the first
    // picture the line uncovers is already the new one.
    await new Promise((done) => setTimeout(done));
  });
  if (kind === "chalk") {
    void transition.ready.then(
      () => {
        late = performance.now() - began > PASS_PATIENCE ? late + 1 : 0;
        const width = box.offsetWidth;
        const run = { ...timing(), fill: "both" as const };
        root.animate({ clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] }, { ...run, pseudoElement: "::view-transition-new(fitting)" });
        root.animate({ translate: ["0px 0px", `${width}px 0px`] }, { ...run, pseudoElement: "::view-transition-group(chalk)" });
      },
      () => {},
    );
  }
  void transition.finished.finally(() => {
    if (mine !== newest) return;
    delete root.dataset.pass;
    box.style.viewTransitionName = line.style.viewTransitionName = "";
  });
}
