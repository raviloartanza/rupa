"use client";

// What takes the fitting away, at the foot of alterations and, where the sheet covers
// that, at the foot of the sheet: the one main action, the two beside it, and one line
// that says what to do next (PRD, FR-15, FR-19, FR-20; DESIGN.md, Voice and Tone).

import { Check, Download, Link2, ScrollText } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { Stitch } from "../stitch";

export type Taken = {
  state: "ready" | "copying" | "copied";
  /** What happened and what to do next. */
  said?: ReactNode;
  wrong?: boolean;
};

export const READY: Taken = { state: "ready" };

const LABELS = { ready: "Copy prompt", copying: "Copying…", copied: "Prompt copied" };

type Props = {
  taken: Taken;
  onCopy: (event: MouseEvent<HTMLButtonElement>) => void;
  onDownload: () => void;
  onLink: () => void;
  /** Left out on the sheet itself, which is what it would open. */
  onRead?: () => void;
  reading?: boolean;
};

export function TakeButtons({ taken, onCopy, onDownload, onLink, onRead, reading }: Props) {
  return (
    <div className="take">
      <p role="status" className="take-said type-interface" data-news={taken.said ? "" : undefined} data-wrong={taken.wrong || undefined}>
        {taken.said ?? "Then paste it into your coding agent."}
      </p>
      <button type="button" className="copy-button" data-state={taken.state} onClick={onCopy}>
        {taken.state === "copied" && <Check size={18} aria-hidden="true" />}
        {LABELS[taken.state]}
        <Stitch />
      </button>
      <div className="take-beside">
        {onRead && (
          <button type="button" className="button take-read" aria-expanded={reading} aria-label="Read prompt" onClick={onRead}>
            <ScrollText size={18} aria-hidden="true" />
            <span className="take-label">Read prompt</span>
            <Stitch />
          </button>
        )}
        <button type="button" className="button take-download" aria-label="Download DESIGN.md" onClick={onDownload}>
          <Download size={18} aria-hidden="true" />
          <span className="take-label">Download DESIGN.md</span>
          <Stitch />
        </button>
        <button type="button" className="button take-link" aria-label="Copy link" onClick={onLink}>
          <Link2 size={18} aria-hidden="true" />
          <span className="take-label">Copy link</span>
          <Stitch />
        </button>
      </div>
    </div>
  );
}
