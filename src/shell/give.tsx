"use client";

// What changes gives way (DESIGN.md, Motion, "Nothing blinks"): a label or an icon to the one
// that comes after it, and what goes before it is taken away. The styles are in shell.css.
import { useEffect, useState, type ReactNode, type TransitionEvent } from "react";

/**
 * Shows `children(value)`, and on a new value lets the old one fade over the new. The new
 * one takes its place at once, so that no width is laid out over several frames.
 */
export function Swap<T extends string | number | boolean>({ value, children, className = "" }: { value: T; children: (value: T) => ReactNode; className?: string }) {
  const [held, setHeld] = useState<{ now: T; was?: T }>({ now: value });
  if (held.now !== value) setHeld({ now: value, was: held.now });
  return (
    <span className={`swap ${className}`}>
      {held.was !== undefined && (
        <span key={`was ${held.was}`} className="swap-was" aria-hidden="true" onAnimationEnd={() => setHeld({ now: value })}>
          {children(held.was)}
        </span>
      )}
      <span key={`now ${value}`} className={held.was === undefined ? undefined : "swap-now"}>
        {children(value)}
      </span>
    </span>
  );
}

/** What the child of a Presence wears on the way out. */
type Gone = { "data-gone"?: true; inert: boolean; onTransitionEnd: (event: TransitionEvent<Element>) => void };

/** As long as what goes is left to fade, where its transition reports no end. */
const AT_MOST = 1000;

/**
 * What appears fades in, and what goes fades out before it is taken away. `value` is what is
 * shown while there is something to show; undefined says that there is none. The child takes
 * the class `presence`, and on the way out is marked `gone` and kept from hand and reader.
 */
export function Presence<T>({ value, children }: { value: T | undefined; children: (value: T, gone: Gone) => ReactNode }) {
  const [held, setHeld] = useState(value);
  if (value !== undefined && value !== held) setHeld(value);
  const gone = value === undefined;
  useEffect(() => {
    if (!gone || held === undefined) return;
    const late = window.setTimeout(() => setHeld(undefined), AT_MOST);
    return () => window.clearTimeout(late);
  }, [gone, held]);
  const shown = value ?? held;
  if (shown === undefined) return null;
  return children(shown, {
    "data-gone": gone || undefined,
    inert: gone,
    // Its own fading, not a transition of something in it that ends on the way up.
    onTransitionEnd: (event) => gone && event.target === event.currentTarget && event.propertyName === "opacity" && setHeld(undefined),
  });
}
