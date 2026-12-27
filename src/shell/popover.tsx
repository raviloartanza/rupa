"use client";

// A menu out of its button (DESIGN.md, Navbar and Theme page; motion/morph.ts): a menu of
// the navbar under it, a menu of the dock above the dock, or a sheet from the lower edge on a
// phone. The browser's own popover: it closes on Escape and on a press outside, and gives the
// focus back.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { morphPopover } from "../motion/morph";

type Props = {
  id: string;
  label: string;
  width: number;
  children: ReactNode;
  className?: string;
  /** Under its button, as in the navbar; else over the bar that holds the button. */
  below?: boolean;
  /** Told as it opens and as it closes, before either is drawn. */
  onToggle?(open: boolean): void;
};

/** Puts the menu by the button that opens it. */
function place(menu: HTMLElement, below?: boolean) {
  const opener = document.querySelector(`[popovertarget="${menu.id}"]`);
  if (!opener) return;
  const box = opener.getBoundingClientRect();
  menu.style.setProperty("--at", `${box.left + box.width / 2}px`);
  if (below) menu.style.setProperty("--over", `${box.bottom + 12}px`);
  else menu.style.setProperty("--under", `${window.innerHeight - (opener.closest("[data-over]") ?? opener).getBoundingClientRect().top + 12}px`);
}

export function Popover({ id, label, width, children, className = "", below, onToggle }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  // A window that changes, a device that turns, or a keyboard that leaves: the button moves.
  useEffect(() => {
    const again = () => menu.current?.matches(":popover-open") && place(menu.current, below);
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [below]);
  return (
    <div
      ref={menu}
      id={id}
      popover="auto"
      role="dialog"
      aria-label={label}
      className={`popover ${className}`}
      data-below={below || undefined}
      style={{ "--width": `${width}px` } as CSSProperties}
      onBeforeToggle={(event) => {
        morphPopover(event);
        onToggle?.(event.newState === "open");
        if (event.newState === "open") place(event.currentTarget, below);
      }}
    >
      {children}
    </div>
  );
}
