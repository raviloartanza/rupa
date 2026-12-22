"use client";

// The search field (DESIGN.md, Interface Components): as it is typed in, a tape measure
// is pulled out along it, and the count is its reading.

import { Search, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Stitch } from "../stitch";

type Props = { value: string; reading: string; onChange: (value: string) => void; className?: string; placeholder?: string };

export function SearchField({ value, reading, onChange, className = "", placeholder = "Name, mood, or trait" }: Props) {
  const input = useRef<HTMLInputElement>(null);

  // "/" goes to the field that is on the screen.
  useEffect(() => {
    const go = (event: KeyboardEvent) => {
      const typing = (event.target as Element).closest?.("input, textarea, dialog");
      if (event.key !== "/" || typing || event.ctrlKey || event.metaKey || !input.current?.checkVisibility()) return;
      event.preventDefault();
      input.current.focus();
    };
    window.addEventListener("keydown", go);
    return () => window.removeEventListener("keydown", go);
  }, []);

  // How far the tape is out: a little for the first letter, all the way at about twenty.
  const pulled = value ? Math.min(1, 0.3 + value.length / 26) : 0;
  return (
    <div className={`search ${className}`} style={{ "--pulled": pulled } as React.CSSProperties}>
      <Search size={18} aria-hidden="true" />
      <input
        ref={input}
        type="search"
        aria-label="Search themes"
        placeholder={placeholder}
        value={value}
        maxLength={60}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // On a phone the field covers the bar while it is in use: "search" on the
          // keyboard gives the bar back.
          if (event.key === "Enter" && window.matchMedia("(max-width: 767px)").matches) event.currentTarget.blur();
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
      />
      <span className="search-reading type-measure" aria-hidden="true">
        {value && reading}
      </span>
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          <X size={18} aria-hidden="true" />
          <Stitch />
        </button>
      )}
      <span className="search-tape" aria-hidden="true">
        <span />
      </span>
      <Stitch />
    </div>
  );
}
