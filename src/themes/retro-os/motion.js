// Windows behave like windows: the one in use comes forward, a title bar drags it, and its
// button rolls it up. Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Windows move only where they are laid out side by side and a mouse is there to move them.
  const desk = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal });
  const each = (selector) => root.querySelectorAll(selector);

  // The window that was last pressed or focused is in front; every other title bar greys.
  const front = (chosen) => {
    for (const one of each("[data-window]")) {
      one.toggleAttribute("data-front", one === chosen);
      one.toggleAttribute("data-back", one !== chosen);
    }
  };
  for (const type of ["pointerdown", "focusin"]) {
    on(root, type, (event) => {
      const chosen = event.target.closest("[data-window]");
      if (chosen) front(chosen);
    });
  }

  // A title bar drags its window. Where it has got to is kept on the window itself.
  let drag = null;
  const move = (one, x, y) => {
    one.dataset.x = x;
    one.dataset.y = y;
    one.style.translate = `${x}px ${y}px`;
  };
  on(root, "pointerdown", (event) => {
    const bar = event.target.closest(".title-bar");
    const one = bar?.closest("[data-window]");
    if (!one || !desk.matches || event.button !== 0 || event.target.closest("button")) return;
    event.preventDefault(); // no text is selected while dragging
    const [x, y] = [Number(one.dataset.x ?? 0), Number(one.dataset.y ?? 0)];
    const box = one.getBoundingClientRect();
    // How far it may go: never past either side of the screen, and never above the page.
    const space = document.documentElement.clientWidth;
    drag = { one, x, y, from: [event.clientX, event.clientY], left: x - box.left, right: x + space - box.right - 24, up: y - box.top - window.scrollY };
  });
  on(window, "pointermove", (event) => {
    if (!drag) return;
    const x = drag.x + event.clientX - drag.from[0];
    const y = drag.y + event.clientY - drag.from[1];
    move(drag.one, Math.min(drag.right, Math.max(drag.left, x)), Math.max(drag.up, y));
  });
  for (const type of ["pointerup", "pointercancel"]) on(window, type, () => (drag = null));
  // Back in one column, or on another screen, every window returns to its place.
  on(window, "resize", () => {
    for (const one of each("[data-window]")) if (one.style.translate) move(one, 0, 0);
  });

  // The button on a title bar rolls its window up to the bar, and down again.
  on(root, "click", (event) => {
    const button = event.target.closest("[data-roll]");
    if (!button) return;
    const one = button.closest("[data-window]");
    const top = one.getBoundingClientRect().top;
    button.setAttribute("aria-expanded", String(!one.toggleAttribute("data-rolled")));
    // Where the layout centres it, it is moved back so the bar stays under the pointer.
    const slip = top - one.getBoundingClientRect().top;
    if (slip) move(one, Number(one.dataset.x ?? 0), Number(one.dataset.y ?? 0) + slip);
  });

  // In-page links bring their section up without adding to the history, and its window forward.
  on(root, "click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && !event.defaultPrevented && document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    const first = target.querySelector("[data-window]");
    if (first) front(first);
  });

  // Every clock on the page tells the visitor's time.
  const tick = () => {
    const now = new Date();
    const time = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, "0")).join(":");
    for (const clock of each("[data-clock]")) clock.textContent = time;
  };
  tick();
  const clock = setInterval(tick, 10000);

  // A window opens as it first comes into view.
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.dataset.risen = "";
        seen.unobserve(target);
      }
    },
    { threshold: 0.15 },
  );
  if (!calm.matches) for (const piece of each("[data-rise]")) seen.observe(piece);

  return () => {
    stop.abort();
    seen.disconnect();
    clearInterval(clock);
  };
}
