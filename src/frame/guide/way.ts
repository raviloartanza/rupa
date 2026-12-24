// The frame's own way to a room (docs/ARCHITECTURE.md, The way to a room). Rooms out of sight
// are only estimated in height, so the way is aimed anew on every frame, and lands exactly
// whatever is drawn as it passes.

/** Takes the page to `target`, until the visitor takes it back; at once where asked to. */
export function go(target: Element, arrived?: () => void, atOnce = false): () => void {
  const root = document.documentElement;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  /** How far the page still has to go, as things stand now. */
  const left = () => Math.min(target.getBoundingClientRect().top - margin, root.scrollHeight - innerHeight - scrollY);
  const calm = atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 0.4 to 0.9 seconds by the distance.
  const duration = calm ? 0 : 400 + 500 * Math.min(1, Math.sqrt(Math.abs(left()) / 12000));
  const ended = new AbortController();
  // Rooms out of sight are skipped, and a fast way outruns the browser's drawing of them: what a
  // step brings near is drawn in that same frame, so that no frame shows bare ground.
  const rooms = [...document.querySelectorAll(".room, .found")];
  /** Whether any of a room is within `beyond` windows of the one in sight. */
  const within = (room: Element, beyond: number) => {
    const box = room.getBoundingClientRect();
    return box.bottom > -innerHeight * beyond && box.top < innerHeight * (1 + beyond);
  };
  const near = (room: Element) => !room.hasAttribute("data-drawn") && within(room, 0.5);
  // A room drawn takes its true height, which moves the others: looked at until none is new.
  const draw = () => {
    for (let more = rooms.filter(near); more.length; more = rooms.filter(near)) {
      for (const room of more) room.setAttribute("data-drawn", "");
    }
  };
  let frame = 0, passed = 0, last: number | undefined, covered = 0, held = 0, there = 0;
  const end = () => {
    if (ended.signal.aborted) return;
    ended.abort();
    cancelAnimationFrame(frame);
    // Those out of sight are skipped again. One in sight would be bare for a frame: it waits.
    rooms.filter((room) => !within(room, 0)).forEach((room) => room.removeAttribute("data-drawn")); // all read, then written
    arrived?.();
  };
  const step = (now = 0) => {
    // A frame that came late counts for no more than 50ms: a way is seen, not skipped.
    passed = duration ? Math.min(1, passed + Math.min(now - (last ?? now), 50) / duration) : 1;
    last = now;
    // Quick off and soft at the end.
    const eased = 1 - (1 - passed) ** 3, off = left();
    scrollBy({ top: passed < 1 ? (off * (eased - covered)) / (1 - covered) : off, behavior: "instant" });
    covered = eased;
    draw();
    // On arrival the rooms then in sight are drawn at their true height, which may move the
    // place: it is looked at until it has held for some frames, or for a second at most.
    if (passed === 1) held = Math.abs(off) < 1 ? held + 1 : 0;
    if (passed === 1 && (held > 6 || ++there > 60)) end();
    else frame = requestAnimationFrame(step);
  };
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"] as const) {
    addEventListener(type, end, { capture: true, passive: true, signal: ended.signal });
  }
  if (calm) step();
  else frame = requestAnimationFrame(step);
  return end;
}
