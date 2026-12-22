// What moves and answers, on both views. Call start(document.body) once the page is
// drawn; it returns stop(). Timing comes from the custom properties, and the styles say
// what each attribute set here looks like.

const CONTROLS = ".button, .app-link, .tab, .chip, .sort";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal });
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const ms = (name) => parseFloat(token(name)) * (token(name).endsWith("ms") ? 1 : 1000) || 0;

  // A piece gives when something lands in it: wide and low, then itself again.
  const squash = (element) => {
    if (calm.matches) return;
    const give = Number(token("--claymorphism-squash")) * 2;
    element.animate([{ transform: "none" }, { transform: `scale(${1 + give}, ${1 - give})` }, { transform: "none" }], {
      duration: ms("--duration-move"),
      easing: token("--ease-spring"),
    });
  };

  // A pressed control gives where it was pressed, and keeps the dent for a moment.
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
    healing.set(control, setTimeout(() => delete control.dataset.dent, ms("--duration-hold")));
  };
  on(root, "pointerdown", (event) => {
    const control = event.target.closest(CONTROLS);
    if (control) press(control, event.clientX, event.clientY);
  });
  on(root, "keydown", (event) => {
    const control = (event.key === "Enter" || event.key === " ") && !event.repeat && event.target.closest(CONTROLS);
    if (control) press(control);
  });
  on(window, "pointerup", release);
  on(window, "pointercancel", release);
  on(root, "keyup", release);

  // Each click is answered by the first of these that knows it, by its data- attribute.
  const answers = {
    // A link within the page travels there, without a step in the browser's history.
    'a[href^="#"]': (link, event) => {
      const target = document.getElementById(link.getAttribute("href").slice(1));
      if (!target || event.defaultPrevented) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    },
    // A pressed chip adds its amount to the total of its group, and the meter follows.
    "[data-add]": (chip) => {
      chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"));
      const group = chip.closest("[data-tally]");
      let total = 0;
      for (const one of group.querySelectorAll('[data-add][aria-pressed="true"]')) total += Number(one.dataset.add);
      const output = group.querySelector("[data-total]");
      output.textContent = total.toFixed(2);
      group.querySelector("[data-meter]").style.setProperty("--value", Math.min(1, total / Number(group.dataset.goal)));
      squash(output.parentElement);
    },
    // Beads fill one after another toward the goal.
    "[data-bead-add]": (more) => {
      const group = more.closest("[data-beads]");
      const beads = [...group.querySelectorAll(".bead")];
      const worth = Number(group.dataset.worth);
      const filled = beads.filter((bead) => "filled" in bead.dataset).length;
      const next = Math.min(beads.length, filled + Number(more.dataset.beadAdd) / worth);
      for (const bead of beads.slice(filled, next)) bead.dataset.filled = "";
      group.querySelector("[data-bead-total]").textContent = String(next * worth);
      more.disabled = next === beads.length;
    },
    // A stepper moves its amount by one, between its ends.
    "[data-step]": (step) => {
      const output = step.parentElement.querySelector("output");
      const { min, max } = output.dataset;
      output.textContent = String(Math.min(Number(max), Math.max(Number(min), Number(output.textContent) + Number(step.dataset.step))));
      squash(output.parentElement);
    },
  };
  on(root, "click", (event) => {
    for (const [selector, answer] of Object.entries(answers)) {
      const found = event.target.closest(selector);
      if (found) return answer(found, event);
    }
  });

  // Pieces land as they first come into view. They are on the page before they move.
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
    seen.disconnect();
  };
}
