"use client";

// The pattern sheet (PRD, FR-18): the whole prompt beside the frame, following the
// settings live, with the lines they changed on chalk. It rolls out like paper. The text
// is only ever prompt()'s own, and is rendered as text.

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { DURATION, gsap, isReduced } from "../../motion";
import { Stitch } from "../stitch";
import { sectionsOf, type Lines } from "./pattern";

/** Lines to a piece: a piece out of sight is not laid out or painted. */
const PIECE = 40;

/** A piece of the prompt. `marks` says of each line: unchanged, changed, or just brushed off. */
const Piece = memo(function Piece({ from, text, marks }: { from: number; text: string; marks: string }) {
  return (
    <div className="prompt-piece">
      {text.split("\n").map((line, i) => (
        <div key={from + i} className="line" data-line={from + i} data-mark={marks[i] === "0" ? undefined : marks[i] === "1" ? "changed" : "brushed"}>
          <span className="line-number" aria-hidden="true">
            {from + i + 1}
          </span>
          {marks[i] === "1" && <span className="sr-only">Changed: </span>}
          <span className="line-text">{line}</span>
        </div>
      ))}
    </div>
  );
});

const lineAt = (body: HTMLElement, line: number) => body.querySelector<HTMLElement>(`[data-line="${line}"]`);

const bring = (body: HTMLElement, line: number, block: ScrollLogicalPosition) =>
  lineAt(body, line)?.scrollIntoView({ block, behavior: isReduced() ? "instant" : "smooth" });

/** Runs of changed lines, each a place to jump to. */
export function hunksOf(changed: Iterable<number>): number[] {
  const starts: number[] = [];
  let last = -2;
  for (const line of changed) {
    if (line > last + 1) starts.push(line);
    last = line;
  }
  return starts;
}

type Props = {
  ref: Ref<HTMLDialogElement>;
  open: boolean;
  /** Undefined while the pattern is on its way. */
  lines: Lines | undefined;
  failed: boolean;
  onRetry: () => void;
  /** A value is sliding: the sheet does not chase it. */
  live: boolean;
  /** The clipboard refused: the whole text stands selected, to be copied by hand. */
  byHand: boolean;
  onLines: () => void;
  onClose: () => void;
  /** The sheet's own way to take the pattern, where it covers the fitting room's. */
  children: ReactNode;
};

export function PatternSheet({ ref, open, lines, failed, onRetry, live, byHand, onLines, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const roll = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLTextAreaElement>(null);
  const [rolled, setRolled] = useState(open);
  const [hunk, setHunk] = useState(-1);

  if (open && !rolled) setRolled(true);

  // Out like paper, and rolled up again; from the right on a laptop, from the foot below it.
  useLayoutEffect(() => {
    const sheet = dialog.current!;
    if (!open && !sheet.open) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const axis = wide ? "xPercent" : "yPercent";
    const reduced = isReduced();
    if (open && !sheet.open) {
      if (wide) sheet.show();
      else sheet.showModal();
      sheet.querySelector<HTMLElement>(".pattern-title")!.focus({ preventScroll: true });
      if (reduced) gsap.fromTo(sheet, { opacity: 0 }, { opacity: 1, duration: DURATION.press });
      else {
        gsap.fromTo(roll.current, { [axis]: 100 }, { [axis]: 0, duration: DURATION.sheet, ease: "settle" });
        gsap.fromTo(paper.current, { [axis]: -100 }, { [axis]: 0, duration: DURATION.sheet, ease: "settle" });
      }
      return;
    }
    const closed = () => {
      sheet.close();
      setRolled(false);
    };
    if (open) {
      // Opened again before it had rolled up.
      gsap.to([roll.current, paper.current], { [axis]: 0, opacity: 1, duration: DURATION.sheet, ease: "settle", overwrite: "auto" });
      gsap.to(sheet, { opacity: 1, duration: DURATION.press, overwrite: "auto" });
      return;
    }
    let closing: gsap.core.Tween;
    if (reduced) closing = gsap.to(sheet, { opacity: 0, duration: DURATION.press, onComplete: closed, overwrite: "auto" });
    else {
      gsap.to(roll.current, { [axis]: 100, duration: DURATION.small, ease: "gather", overwrite: "auto" });
      closing = gsap.to(paper.current, { [axis]: -100, duration: DURATION.small, ease: "gather", overwrite: "auto", onComplete: closed });
    }
    // A closing that is taken back must not close. Overwriting alone leaves it to finish: it
    // takes hold only when the new movement is first drawn, after one that ends in that frame.
    return () => void closing.kill();
  }, [open]);

  useEffect(() => {
    if (byHand && open) {
      hand.current?.focus();
      hand.current?.select();
    }
  }, [byHand, open, lines]);

  // Which lines were marked a moment ago: a mark that goes is brushed off.
  const [marked, setMarked] = useState<{ changed: ReadonlySet<number>; before: ReadonlySet<number> }>({
    changed: new Set(),
    before: new Set(),
  });
  if (lines && marked.changed !== lines.changed) setMarked({ changed: lines.changed, before: marked.changed });

  const pieces = useMemo(() => {
    if (!lines) return [];
    return Array.from({ length: Math.ceil(lines.lines.length / PIECE) }, (_, i) => {
      const from = i * PIECE;
      const text = lines.lines.slice(from, from + PIECE);
      const marks = text.map((_, j) => (lines.changed.has(from + j) ? "1" : marked.before.has(from + j) ? "2" : "0")).join("");
      return { from, text: text.join("\n"), marks };
    });
  }, [lines, marked.before]);

  const sections = useMemo(() => (lines ? sectionsOf(lines.lines) : []), [lines]);
  const hunks = useMemo(() => (lines ? hunksOf(lines.changed) : []), [lines]);

  // The sheet answers a change too: where none of what just changed is in sight, it goes there.
  const last = useRef<string[]>([]);
  useEffect(() => {
    if (!lines) return;
    const before = last.current;
    if (live) return;
    last.current = lines.lines;
    if (!open || !before.length || byHand) return;
    const fresh = lines.lines.flatMap((line, i) => (line === before[i] ? [] : [i]));
    if (!fresh.length) return;
    const view = body.current!.getBoundingClientRect();
    const inSight = fresh.some((line) => {
      const box = lineAt(body.current!, line)!.getBoundingClientRect();
      return box.height > 0 && box.bottom > view.top && box.top < view.bottom;
    });
    if (!inSight) bring(body.current!, fresh[0], "center");
    for (const line of fresh) {
      const element = lineAt(body.current!, line)!;
      delete element.dataset.fresh;
      void element.offsetWidth;
      element.dataset.fresh = "";
    }
    setHunk(-1);
  }, [lines, live, open, byHand]);

  function jump(by: number) {
    const next = hunk < 0 ? (by > 0 ? 0 : hunks.length - 1) : (hunk + by + hunks.length) % hunks.length;
    setHunk(next);
    bring(body.current!, hunks[next], "center");
  }

  const count = (value: number) => value.toLocaleString("en");

  return (
    <dialog
      ref={(element) => {
        dialog.current = element;
        if (typeof ref === "function") return ref(element);
        if (ref) ref.current = element;
      }}
      className="pattern-sheet"
      aria-labelledby="pattern-title"
      aria-describedby="pattern-is"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => event.key === "Escape" && (event.preventDefault(), onClose())}
    >
      <div ref={roll} className="pattern-roll">
        <span className="pattern-curl" aria-hidden="true" />
        <div ref={paper} className="pattern-paper">
          <header className="pattern-head">
            {/* "Pattern" is the image around it; what is in it is named plainly, beneath. */}
            <div className="pattern-names">
              <h2 id="pattern-title" className="pattern-title type-heading" tabIndex={-1}>
                The pattern
              </h2>
              <p id="pattern-is" className="type-interface">
                This is your prompt
              </p>
            </div>
            {lines && (
              <p className="pattern-measure type-measure">
                {count(lines.lines.length - 1)} lines <span aria-hidden="true">·</span> {count(lines.text.length)} characters
              </p>
            )}
            <button type="button" className="pattern-icon pattern-close" aria-label="Close the prompt" onClick={onClose}>
              <X size={20} aria-hidden="true" />
              <Stitch />
            </button>
          </header>
          {lines && (
            <div className="pattern-changes">
              {hunks.length ? (
                <>
                  <p className="changed-count type-measure">
                    {count(lines.changed.size)} {lines.changed.size === 1 ? "line" : "lines"} changed by you
                  </p>
                  <button type="button" className="pattern-icon" aria-label="Previous change" onClick={() => jump(-1)}>
                    <ArrowUp size={18} aria-hidden="true" />
                    <Stitch />
                  </button>
                  <button type="button" className="pattern-icon" aria-label="Next change" onClick={() => jump(1)}>
                    <ArrowDown size={18} aria-hidden="true" />
                    <Stitch />
                  </button>
                </>
              ) : (
                <p className="type-interface text-ink-soft">The default cut. Alter a setting and its lines turn to chalk here.</p>
              )}
            </div>
          )}
          {lines && !byHand && (
            <nav className="pattern-sections" aria-label="Sections of the prompt">
              {sections.map((section) => (
                <button key={section.line} type="button" className="pattern-section type-measure" onClick={() => bring(body.current!, section.line, "start")}>
                  {section.title}
                  <Stitch />
                </button>
              ))}
            </nav>
          )}
          {byHand && (
            <div className="pattern-hand">
              <p className="type-interface">Your browser would not let us copy. The text is selected: {keys()}</p>
              <button type="button" className="button" onClick={onLines}>
                Show the lines
                <Stitch />
              </button>
            </div>
          )}
          <div ref={body} className="pattern-body type-prompt" role="region" aria-label="Prompt" tabIndex={byHand ? -1 : 0}>
            {failed ? (
              <div className="pattern-failed type-interface">
                <p>The prompt did not arrive. Check your connection, then try again.</p>
                <button type="button" className="button" onClick={onRetry}>
                  Try again
                  <Stitch />
                </button>
              </div>
            ) : !rolled ? null : !lines ? (
              <p className="pattern-waiting type-interface">Unrolling your prompt…</p>
            ) : byHand ? (
              <textarea ref={hand} className="pattern-text type-prompt" readOnly value={lines.text} aria-label="The whole prompt" />
            ) : (
              pieces.map((piece) => <Piece key={piece.from} {...piece} />)
            )}
          </div>
          <footer className="pattern-take">{children}</footer>
        </div>
      </div>
    </dialog>
  );
}

/** How this visitor copies a selection. */
function keys() {
  if (typeof window === "undefined") return "press Ctrl+C.";
  if (window.matchMedia("(pointer: coarse)").matches) return "tap Copy.";
  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "press ⌘C." : "press Ctrl+C.";
}
