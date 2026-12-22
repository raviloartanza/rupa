// A [data-piece] is carried by its pin ([data-grip]) with a finger or a mouse (a mouse may take
// it anywhere but a control) and held by tape where it is put down, at a new angle, on top. By
// keyboard, Enter on the pin lifts and sticks, the arrow keys carry. Nothing leaves its
// [data-table]. The top of a .deck may be swiped away; the things of a [data-slip] section are
// dealt as it is reached. Under reduced motion only the hand moves things. start() returns stop().

const STEPS = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (type, listener) => root.addEventListener(type, listener, { signal: stop.signal });
  const place = (piece, axis) => parseFloat(piece.style.getPropertyValue(`--${axis}`)) || 0;
  const pinned = (event) => event.target.closest("[data-grip]")?.closest("[data-piece]");
  let top = 10;
  let hand = null; // the piece a pointer holds, and where on it
  let swipe = null;

  // The pin is a toggle: pressed while its thing is in the hand.
  const held = (piece, is) => piece.querySelector("[data-grip]").setAttribute("aria-pressed", is);

  function lift(piece) {
    held(piece, true);
    piece.dataset.held = "";
    delete piece.dataset.taped;
    piece.style.zIndex = ++top;
  }

  /** Moves a piece by x, y from where it was laid, but never past the edges of its table. */
  function carry(piece, x, y) {
    const table = piece.closest("[data-table]").getBoundingClientRect();
    const box = piece.getBoundingClientRect();
    const [was, wasY] = [place(piece, "x"), place(piece, "y")];
    const next = Math.min(Math.max(x, was + table.left - box.left), was + table.right - box.right);
    piece.style.setProperty("--x", `${next}px`);
    piece.style.setProperty("--y", `${Math.min(Math.max(y, wasY + table.top - box.top), wasY + table.bottom - box.bottom)}px`);
    if (!calm.matches) piece.style.setProperty("--sway", `${Math.max(-10, Math.min(10, (next - was) * 0.5))}deg`);
  }

  function stick(piece) {
    held(piece, false);
    delete piece.dataset.held;
    piece.dataset.taped = "";
    // An angle of its own, from where it landed.
    piece.style.setProperty("--lie", `${(Math.abs(Math.round(place(piece, "x") + place(piece, "y"))) % 13) - 6}deg`);
    piece.style.removeProperty("--sway");
  }

  on("pointerdown", (event) => {
    if (event.button) return;
    if (event.target.closest(".deck")) swipe = { x: event.clientX, y: event.clientY };
    const piece = event.target.closest("[data-piece]");
    if (!piece || (!event.target.closest("[data-grip]") && (event.pointerType !== "mouse" || event.target.closest("a, button")))) return;
    event.preventDefault();
    piece.setPointerCapture(event.pointerId);
    hand = { piece, x: event.clientX - place(piece, "x"), y: event.clientY - place(piece, "y") };
    lift(piece);
  });
  on("pointermove", (event) => {
    if (hand) carry(hand.piece, event.clientX - hand.x, event.clientY - hand.y);
  });
  const release = (event) => {
    if (hand) stick(hand.piece);
    hand = null;
    const [across, down] = swipe ? [event.clientX - swipe.x, event.clientY - swipe.y] : [0, 0];
    if (Math.abs(across) > 60 && Math.abs(across) > Math.abs(down)) root.querySelector("[data-next]")?.click();
    swipe = null;
  };
  on("pointerup", release);
  on("pointercancel", release);

  // A click with no pointer behind it is Enter or Space.
  on("click", (event) => {
    const piece = event.detail === 0 && pinned(event);
    if (!piece) return;
    if ("held" in piece.dataset) stick(piece);
    else lift(piece);
  });
  on("keydown", (event) => {
    const step = STEPS[event.key];
    const piece = step && pinned(event);
    if (!piece) return;
    event.preventDefault();
    if (!("held" in piece.dataset)) lift(piece);
    carry(piece, place(piece, "x") + step[0], place(piece, "y") + step[1]);
  });
  on("focusout", (event) => {
    const piece = pinned(event);
    if (piece && "held" in piece.dataset && !hand) stick(piece);
  });

  // Only what is still below the window waits to be dealt.
  const slips = calm.matches ? [] : [...root.querySelectorAll("[data-slip]")].filter((one) => one.getBoundingClientRect().top > window.innerHeight);
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        target.dataset.slip = "in";
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  for (const section of slips) {
    section.dataset.slip = "out";
    reached.observe(section);
  }

  return () => {
    stop.abort();
    reached.disconnect();
    for (const section of slips) section.dataset.slip = "";
  };
}
