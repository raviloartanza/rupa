// The controls are real. A knob (label[data-knob] around a range input) turns when it is
// dragged up or to the right, by the arrow keys, and by the minus and plus keys beside it.
// A finger turns it sideways: up and down still scrolls the page (touch-action: pan-y).
// A panel is dark until it comes into view, then tests itself: every lamp lights and every
// needle sweeps to the end before it settles. The lamp of the section in view stays lit in
// the masthead. Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (type, listener) => root.addEventListener(type, listener, { signal: stop.signal });
  // A time token in milliseconds: a build tool may write 300ms as .3s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };

  // --- Knobs. The range input stays the truth, for keyboards and for whatever reads it.
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  const turnTo = (input, value) => {
    const before = input.value;
    setValue.call(input, String(value)); // the input holds it within min, max, and step
    if (input.value !== before) input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  on("input", (event) => {
    const knob = event.target.closest("[data-knob]");
    if (!knob) return;
    const { value, min, max } = event.target;
    const share = (value - min) / (max - min);
    knob.style.setProperty("--turn", share);
    const stage = knob.querySelector("[data-object]");
    if (stage) stage.dataset.turn = share; // the object follows
  });

  let held = null;
  on("pointerdown", (event) => {
    const knob = event.target.closest("[data-knob]");
    const input = knob?.querySelector("input");
    if (!input || event.button) return;
    event.preventDefault();
    input.focus({ preventScroll: true });
    knob.setPointerCapture(event.pointerId);
    knob.dataset.turning = "";
    held = { knob, input, x: event.clientX, y: event.clientY, from: Number(input.value) };
  });
  on("pointermove", (event) => {
    if (!held) return;
    const { input, x, y, from } = held;
    // The whole range is a drag of 220 pixels, up or across.
    turnTo(input, from + ((event.clientX - x + y - event.clientY) / 220) * (input.max - input.min));
  });
  const release = () => {
    if (held) delete held.knob.dataset.turning;
    held = null;
  };
  on("pointerup", release);
  on("pointercancel", release);
  on("click", (event) => {
    const key = event.target.closest("[data-step]");
    const input = key?.closest("[data-control]")?.querySelector('input[type="range"]');
    if (input) turnTo(input, Number(input.value) + Number(key.dataset.step) * (Number(input.step) || 1));
  });

  // --- Power on: each panel once, as it is reached.
  const timers = new Set();
  const panels = calm.matches ? [] : [...root.querySelectorAll(".unit, .panel, .app-nav")];
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        target.dataset.power = "test";
        timers.add(setTimeout(() => delete target.dataset.power, ms("--duration-scene") / 2));
      }
    },
    { threshold: 0.1 },
  );
  for (const panel of panels) {
    panel.dataset.power = "off";
    reached.observe(panel);
  }

  // --- The masthead's lamp marks the section in view.
  const links = [...root.querySelectorAll('.landing nav a[href^="#"]')];
  const reading = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        for (const link of links) {
          if (link.getAttribute("href") === `#${target.id}`) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        }
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  for (const section of root.querySelectorAll(".landing main > [id]")) reading.observe(section);

  return () => {
    stop.abort();
    reached.disconnect();
    reading.disconnect();
    for (const timer of timers) clearTimeout(timer);
    for (const panel of panels) delete panel.dataset.power;
    release();
  };
}
