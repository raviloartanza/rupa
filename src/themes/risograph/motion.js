// Two drums that never quite register. The pointer pushes the second ink off the first and a loose
// spring brings it back; a quick scroll slips it too, so a finger moves it as a mouse does. A part
// marked data-print that is below the window is held blank until it is reached, then struck: one
// ink, then the other (the stylesheet). Under reduced motion both inks are there from the start,
// a hair apart, and stay so.
// Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  // Where the second drum rests, in pixels: --risograph-slip, to the right and a little up.
  const rest = () => {
    const value = getComputedStyle(root).getPropertyValue("--risograph-slip").trim();
    const unit = value.endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1;
    return parseFloat(value) * unit || 4;
  };

  // --- Registration: where the second drum is, where it is pushed to, and how fast it goes.
  const at = [rest(), rest() * -0.6];
  const goal = [...at];
  const speed = [0, 0];
  let frame = 0;
  let last = 0;

  function tick(now) {
    const dt = Math.min(now - last, 32) / 1000;
    last = now;
    let moving = 0;
    for (const axis of [0, 1]) {
      speed[axis] = (speed[axis] + (goal[axis] - at[axis]) * 140 * dt) * Math.exp(-7 * dt);
      at[axis] += speed[axis] * dt;
      moving += Math.abs(speed[axis]) + Math.abs(goal[axis] - at[axis]);
    }
    root.style.setProperty("--reg-x", `${at[0].toFixed(2)}px`);
    root.style.setProperty("--reg-y", `${at[1].toFixed(2)}px`);
    frame = moving > 0.05 ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame || calm.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  on(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const slip = rest();
    // As far as the slip itself either way: further, and a heading is no longer read.
    goal[0] = slip + (event.clientX / window.innerWidth - 0.5) * slip * 2;
    goal[1] = slip * -0.6 + (event.clientY / window.innerHeight - 0.5) * slip * 2;
    wake();
  });
  let scrolled = window.scrollY;
  on(window, "scroll", () => {
    const step = Math.max(-40, Math.min(40, window.scrollY - scrolled));
    scrolled = window.scrollY;
    speed[1] += step * 1.5;
    speed[0] += Math.abs(step) * 0.75;
    wake();
  });

  // --- Printing as it is reached, each part once.
  const waiting = calm.matches ? [] : [...root.querySelectorAll("[data-print]")].filter((part) => part.getBoundingClientRect().top > window.innerHeight);
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        target.dataset.print = "on";
      }
    },
    { threshold: 0.35 },
  );
  for (const part of waiting) {
    part.dataset.print = "off";
    reached.observe(part);
  }

  return () => {
    stop.abort();
    reached.disconnect();
    cancelAnimationFrame(frame);
    for (const name of ["--reg-x", "--reg-y"]) root.style.removeProperty(name);
    for (const part of waiting) part.dataset.print = "";
  };
}
