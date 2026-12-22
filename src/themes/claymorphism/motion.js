// Call start(document.body) once the page is drawn; it returns stop().

const CONTROLS = ".button, .app-link, .tab, .chip, .sort";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal });
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  // A time in milliseconds: a build tool may write 700ms as .7s.
  const time = (name) => parseFloat(token(name)) * (token(name).endsWith("ms") ? 1 : 1000);

  // A pressed control keeps its dent for a moment.
  const healing = new WeakMap();
  let held = null;
  const press = (control, x, y) => {
    const box = control.getBoundingClientRect();
    clearTimeout(healing.get(control));
    control.style.setProperty("--dent-x", `${x === undefined ? box.width / 2 : x - box.left}px`);
    control.style.setProperty("--dent-y", `${y === undefined ? box.height / 2 : y - box.top}px`);
    delete control.dataset.dent;
    control.dataset.pressed = "";
    held = control;
  };
  const release = () => {
    if (!held) return;
    const control = held;
    held = null;
    delete control.dataset.pressed;
    control.dataset.dent = "";
    healing.set(control, setTimeout(() => delete control.dataset.dent, time("--duration-hold")));
  };
  on(root, "pointerdown", (event) => {
    const control = event.target.closest(CONTROLS);
    if (control) press(control, event.clientX, event.clientY);
  });
  on(root, "keydown", (event) => {
    const control = (event.key === "Enter" || event.key === " ") && !event.repeat && event.target.closest(CONTROLS);
    if (control) press(control);
  });
  for (const type of ["pointerup", "pointercancel", "keyup"]) on(window, type, release);

  // In-page links glide without adding to the history.
  on(root, "click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && !event.defaultPrevented && document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  // A changed number squashes its box once.
  const numbers = new MutationObserver((changes) => {
    if (calm.matches) return;
    const give = Number(token("--claymorphism-squash")) * 2;
    const landed = new Set(changes.map(({ target }) => (target.nodeType === 3 ? target.parentElement : target).closest("output")));
    for (const output of landed) {
      output?.parentElement.animate([{ transform: "none" }, { transform: `scale(${1 + give}, ${1 - give})` }, { transform: "none" }], {
        duration: time("--duration-move"),
        easing: token("--ease-spring"),
      });
    }
  });
  numbers.observe(root, { subtree: true, childList: true, characterData: true });

  // Pieces land as they first come into view.
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.dataset.risen = "";
        seen.unobserve(target);
      }
    },
    { threshold: 0.2 },
  );
  if (!calm.matches) for (const piece of root.querySelectorAll("[data-rise]")) seen.observe(piece);

  return () => {
    stop.abort();
    numbers.disconnect();
    seen.disconnect();
  };
}
