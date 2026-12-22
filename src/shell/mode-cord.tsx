"use client";

// The pull cord for the mode (DESIGN.md, Effects): pulled or pressed, it stretches and
// swings, and the light of the whole room changes from the cord outward.

import { Lamp, Sun, SunMoon } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { CURVE, DURATION, gsap, isReduced } from "../motion";
import { swinging } from "../motion/swing";
import { MODE_KEY, nextMode, readMode, type Mode } from "./mode";
import { Stitch } from "./stitch";
import { keep, recall } from "./storage";
import { announce, useClient } from "./use-client";

const MODES = { day: { name: "Day", Icon: Sun }, evening: { name: "Evening", Icon: Lamp }, system: { name: "System", Icon: SunMoon } };
const DARK = "(prefers-color-scheme: dark)";
/** How far the cord has to be pulled to switch without a click. */
const PULL = 14;
/** The length of the string at rest, as shell.css draws it. */
const STRING = 36;

function useSystemDark() {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(DARK);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(DARK).matches,
    () => false,
  );
}

/** Changes the light: a circle that opens from the cord, or under reduced motion a fade. */
function light(apply: () => void, x: number, y: number) {
  if (!document.startViewTransition) return apply();
  const root = document.documentElement;
  const reduced = isReduced();
  const kind = reduced ? "mode-fade" : "mode-spread";
  root.classList.add(kind);
  const transition = document.startViewTransition(apply);
  if (!reduced) {
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    void transition.ready.then(
      () =>
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: DURATION.sheet * 1000, easing: `cubic-bezier(${CURVE.settle})`, pseudoElement: "::view-transition-new(root)" },
        ),
      () => {},
    );
  }
  void transition.finished.finally(() => root.classList.remove(kind));
}

export function ModeCord() {
  const mode = useClient<Mode>(() => readMode(recall(MODE_KEY)), "system");
  const next = nextMode(mode, useSystemDark());
  const drop = useRef<HTMLSpanElement>(null);
  const swing = useRef<ReturnType<typeof swinging>>(null);
  const grip = useRef({ from: 0, pulled: 0, held: false, spent: false });

  useEffect(() => {
    // The element, not the ref: React empties the ref as the page is left, a frame or more
    // before this effect is taken down.
    const cord = drop.current!;
    swing.current = swinging((angle) => void (cord.style.rotate = `${angle}deg`));
    return () => swing.current?.stop();
  }, []);

  function stretch(by: number) {
    grip.current.pulled = by;
    // The cord may have left the page with its string still springing back.
    drop.current?.style.setProperty("--pulled", `${by}px`);
    drop.current?.style.setProperty("--stretch", String(1 + by / STRING));
  }
  function release() {
    if (isReduced()) return stretch(0);
    const at = { by: grip.current.pulled };
    gsap.to(at, { by: 0, duration: DURATION.sheet, ease: "snap", onUpdate: () => stretch(at.by) });
  }

  function change() {
    const weight = drop.current!.lastElementChild!.getBoundingClientRect();
    light(
      () =>
        flushSync(() => {
          const root = document.documentElement;
          if (next === "system") delete root.dataset.mode;
          else root.dataset.mode = next;
          keep(MODE_KEY, next);
          announce();
        }),
      weight.left + weight.width / 2,
      weight.top + weight.height / 2,
    );
    if (!isReduced()) swing.current?.push(130);
  }

  const { name, Icon } = MODES[mode];
  return (
    <button
      type="button"
      className="cord"
      aria-label={`Mode: ${name}. Pull for ${MODES[next].name}`}
      onClick={() => {
        // The end of a long pull has already changed the light.
        if (grip.current.spent) return void (grip.current.spent = false);
        stretch(10);
        release();
        change();
      }}
      onPointerEnter={(event) => void (event.pointerType === "mouse" && !isReduced() && swing.current?.push(28))}
      onPointerDown={(event) => {
        grip.current = { from: event.clientY, pulled: 0, held: true, spent: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (grip.current.held) stretch(Math.min(Math.max(event.clientY - grip.current.from, 0), 40));
      }}
      onPointerUp={() => {
        grip.current.held = false;
        if (grip.current.pulled > PULL) {
          grip.current.spent = true;
          change();
          release();
        } else stretch(0);
      }}
      onPointerCancel={() => {
        grip.current.held = false;
        release();
      }}
    >
      <span className="cord-name type-interface">
        <Icon size={18} aria-hidden="true" />
        {name}
      </span>
      <span ref={drop} className="cord-drop" aria-hidden="true">
        <span className="cord-string" />
        <span className="cord-weight" />
      </span>
      <Stitch />
    </button>
  );
}
