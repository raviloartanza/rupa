// Three quiet movements. The light from the window drifts as the page is read: --day runs on
// the root from 0 (morning) at the top to 1 (night) at the end. A mat that comes into view
// arrives once, slowly, and settles. A press leaves one ring on the surface, as on water.
// Nothing loops, and under reduced motion nothing drifts, arrives, or ripples.
// Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches) return () => {};
  const stop = new AbortController();
  const page = document.documentElement;
  // A time token in milliseconds: a build tool may write 700ms as .7s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };
  const ease = () => getComputedStyle(root).getPropertyValue("--ease-out").trim() || "ease-out";

  // --- The light: one reading a frame, from how far down the page the reader is.
  let frame = 0;
  const read = () => {
    frame = 0;
    const room = page.scrollHeight - window.innerHeight;
    page.style.setProperty("--day", String(room > 0 ? Math.min(1, window.scrollY / room).toFixed(3) : 0));
  };
  window.addEventListener("scroll", () => (frame ||= requestAnimationFrame(read)), { passive: true, signal: stop.signal });
  read();

  // --- Arrivals. What is already in view arrives at once, the rest as it is reached.
  const arrivals = [...root.querySelectorAll("[data-settle], .panel")];
  const seen = new IntersectionObserver(
    (entries) => {
      let turn = 0;
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        delete target.dataset.away;
        target.animate(
          [{ opacity: 0, translate: "0 1.25rem" }, { opacity: 1, translate: "0 0" }],
          { duration: ms("--duration-scene"), delay: turn++ * ms("--duration-quick") * 0.5, easing: ease(), fill: "backwards" },
        );
      }
    },
    { threshold: 0.15 },
  );
  for (const one of arrivals) {
    one.dataset.away = "";
    seen.observe(one);
  }

  // --- Mats that change places slide to their new one.
  // Where they lay is noted as a click starts, before anything changes.
  const mats = () => [...root.querySelectorAll("[data-mat]")];
  let places = new Map();
  root.addEventListener("click", () => (places = new Map(mats().map((mat) => [mat, mat.getBoundingClientRect()]))), { capture: true, signal: stop.signal });
  const moved = new MutationObserver(() => {
    for (const mat of mats()) {
      const [was, now] = [places.get(mat), mat.getBoundingClientRect()];
      if (was && (was.x !== now.x || was.y !== now.y)) {
        mat.animate([{ translate: `${was.x - now.x}px ${was.y - now.y}px`, opacity: 0.5 }, { translate: "0 0", opacity: 1 }], { duration: ms("--duration-move"), easing: ease() });
      }
    }
  });
  moved.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-chosen"] });

  // --- A ring on the water, from where the finger landed.
  root.addEventListener(
    "pointerdown",
    (event) => {
      const pressed = event.target.closest(".button, .app-link, .tab");
      if (!pressed || pressed.disabled) return;
      const box = pressed.getBoundingClientRect();
      const ring = document.createElement("span");
      ring.className = "ripple";
      ring.style.left = `${event.clientX - box.left}px`;
      ring.style.top = `${event.clientY - box.top}px`;
      ring.setAttribute("aria-hidden", "true");
      ring.addEventListener("animationend", () => ring.remove());
      pressed.append(ring);
    },
    { signal: stop.signal },
  );

  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
    seen.disconnect();
    moved.disconnect();
    for (const one of arrivals) delete one.dataset.away;
    for (const ring of root.querySelectorAll(".ripple")) ring.remove();
    page.style.removeProperty("--day");
  };
}
