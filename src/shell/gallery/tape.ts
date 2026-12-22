// The tape measure (DESIGN.md, Effects): pulled out to the pointer or by a finger, it
// shows its true length in pixels; let go, it snaps back.
import { DURATION, gsap } from "../../motion";

/** How far it stands out of its case at rest. */
const STUB = 56;

export function tapeMeasure(row: HTMLElement, { reduced, fine }: { reduced: boolean; fine: boolean }) {
  const gone = new AbortController();
  const listen = { signal: gone.signal };
  const strip = row.querySelector<HTMLElement>(".tape-strip")!;
  const hook = row.querySelector<HTMLElement>(".tape-hook")!;
  const reading = row.querySelector<HTMLElement>(".tape-reading")!;
  const window_ = row.querySelector<HTMLElement>(".tape-window")!;
  const tape = { length: STUB };
  let longest = 0;
  let held = false;

  /** With a mouse it rests in its case; on touch it lies across the screen. */
  const rest = () => (fine ? STUB : longest);
  const origin = () => window_.getBoundingClientRect().left;

  function draw() {
    const { length } = tape;
    strip.style.transform = `translateX(${length - longest}px)`;
    const at = Math.min(Math.max(length - hook.offsetWidth / 2, 0), longest - hook.offsetWidth);
    hook.style.transform = `translateX(${at}px)`;
    // The 44 px it is taken by are about the hook, and never past the screen's edge.
    hook.style.setProperty("--reach", `${Math.min(hook.offsetWidth / 2 - 22, longest - 44 - at)}px`);
    const text = `${Math.round(length)} px`;
    reading.textContent = text;
    // Beyond the hook while there is room, else on the tape before it.
    const after = length + hook.offsetWidth / 2 + 4;
    reading.style.transform = `translateX(${after + reading.offsetWidth <= longest ? after : length - reading.offsetWidth - hook.offsetWidth}px)`;
    hook.setAttribute("aria-valuenow", String(Math.round(length)));
    hook.setAttribute("aria-valuetext", `${Math.round(length)} pixels`);
  }

  function pull(to: number) {
    gsap.killTweensOf(tape);
    tape.length = Math.min(Math.max(to, 0), longest);
    draw();
  }

  function letGo() {
    if (tape.length === rest()) return;
    gsap.killTweensOf(tape);
    if (reduced) return pull(rest());
    gsap.to(tape, { length: rest(), duration: DURATION.small, ease: "snap", onUpdate: draw });
  }

  function measure() {
    longest = window_.clientWidth;
    strip.style.width = `${longest}px`;
    hook.setAttribute("aria-valuemax", String(Math.round(longest)));
    pull(rest());
  }

  if (fine) {
    let out = false;
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || held) return;
        // Over the display line and the tape, not down among the hangers.
        const lede = row.parentElement!.getBoundingClientRect();
        const near = event.clientY > lede.top - 8 && event.clientY < lede.bottom + 8 && event.clientX > origin();
        if (near) pull(Math.max(event.clientX - origin(), STUB));
        else if (out) letGo();
        out = near;
      },
      listen,
    );
  }

  row.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button) return;
      held = true;
      row.setPointerCapture(event.pointerId);
      pull(event.clientX - origin());
    },
    listen,
  );
  row.addEventListener("pointermove", (event) => void (held && pull(event.clientX - origin())), listen);
  for (const type of ["pointerup", "pointercancel"] as const) {
    row.addEventListener(
      type,
      () => {
        if (!held) return;
        held = false;
        letGo();
      },
      listen,
    );
  }

  // Every drag has another way.
  hook.addEventListener(
    "keydown",
    (event) => {
      const by = event.shiftKey ? 100 : 10;
      const to = {
        ArrowRight: tape.length + by,
        ArrowUp: tape.length + by,
        ArrowLeft: tape.length - by,
        ArrowDown: tape.length - by,
        PageUp: tape.length + 100,
        PageDown: tape.length - 100,
        Home: 0,
        End: longest,
        Escape: rest(),
      }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      pull(to);
    },
    listen,
  );
  hook.addEventListener("blur", letGo, listen);

  const sized = new ResizeObserver(measure);
  sized.observe(window_);
  measure();

  return () => {
    gone.abort();
    sized.disconnect();
    gsap.killTweensOf(tape);
  };
}
