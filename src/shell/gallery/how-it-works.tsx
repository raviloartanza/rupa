"use client";

// "How it works" (PRD, FR-27): three steps, as a sheet.
import type { RefObject } from "react";
import { shrinkDialog } from "../../motion/morph";

const STEPS = [
  ["Explore", "Drag the room, search, or filter until a look fits your application."],
  ["Make it yours", "Open it. Choose a palette and two typefaces, and watch it change. Every theme has a guide to its components."],
  ["Hand it to your agent", "Press Copy prompt and paste it. Your coding agent designs your own screens in that look."],
] as const;

export function HowItWorks({ sheet, onClose }: { sheet: RefObject<HTMLDialogElement | null>; onClose(): void }) {
  return (
    <dialog
      ref={sheet}
      className="sheet how"
      aria-labelledby="how-title"
      onClose={(event) => {
        shrinkDialog(event.currentTarget);
        onClose();
      }}
      // A press beside the sheet closes it.
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div>
        <h2 id="how-title" className="type-title">
          How it works
        </h2>
        <ol>
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="type-label" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <form method="dialog">
          <button className="pill pill-main">Close</button>
        </form>
      </div>
    </dialog>
  );
}
