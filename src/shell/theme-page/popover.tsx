"use client";

// A menu above the dock, or a sheet from the lower edge on a phone. The browser's own
// popover: it closes on Escape and on a press outside, and gives the focus back.
import type { CSSProperties, ReactNode } from "react";
import { morphPopover } from "../../motion/morph";

type Props = { id: string; label: string; width: number; children: ReactNode; className?: string };

export function Popover({ id, label, width, children, className = "" }: Props) {
  return (
    <div
      id={id}
      popover="auto"
      role="dialog"
      aria-label={label}
      className={`popover ${className}`}
      style={{ "--width": `${width}px` } as CSSProperties}
      onBeforeToggle={(event) => {
        morphPopover(event);
        if (event.newState !== "open") return;
        // Over the button that opened it, above the bar that holds that button.
        const opener = document.querySelector(`[popovertarget="${id}"]`);
        if (!opener) return;
        const box = opener.getBoundingClientRect();
        const bar = (opener.closest("[data-over]") ?? opener).getBoundingClientRect();
        event.currentTarget.style.setProperty("--at", `${box.left + box.width / 2}px`);
        event.currentTarget.style.setProperty("--under", `${window.innerHeight - bar.top + 12}px`);
      }}
    >
      {children}
    </div>
  );
}
