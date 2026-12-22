// Depth follows the scroll, a pane takes the tint of the animal under it and is lit where touched,
// frosts over when reached, stirred water flashes, and a slow device gets lighter water.
// Call start(document.body) once the page is drawn; it returns stop().

const GLASS = ".glass, .app-nav, .app-header, .figure, .chart";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  const every = (selector) => root.querySelectorAll(selector);

  // --- Tint: each pane takes the colour of the animal whose light covers most of it.
  const seen = new Set();
  function tint() {
    const lights = [...every("[data-creature]:not(.mini, .adrift)")].map((animal) => {
      const { left, right, top, bottom, width, height } = animal.getBoundingClientRect();
      // Its light reaches a third of its own size beyond it.
      return { glow: animal.dataset.glow, left: left - width / 3, right: right + width / 3, top: top - height / 3, bottom: bottom + height / 3 };
    });
    for (const pane of seen) {
      const box = pane.getBoundingClientRect();
      let [most, glow] = [0, ""];
      for (const light of lights) {
        const area = Math.max(0, Math.min(box.right, light.right) - Math.max(box.left, light.left)) * Math.max(0, Math.min(box.bottom, light.bottom) - Math.max(box.top, light.top));
        if (area > most) [most, glow] = [area, light.glow];
      }
      if (glow) pane.dataset.tint = glow;
      else delete pane.dataset.tint;
    }
  }

  // --- Depth: 0 at the surface, 1 at the foot, which the gauge calls 4,000 m.
  let [frame, before, scrolled] = [0, 0, -500];
  function sound() {
    frame = 0;
    const room = document.documentElement.scrollHeight - window.innerHeight;
    const depth = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
    // Lighter water is not painted again.
    for (const water of every(root.dataset.water ? ".gauge" : ".sea, .app-backdrop, .gauge")) water.style.setProperty("--depth", depth.toFixed(3));
    for (const readout of every("[data-depth]")) readout.textContent = `${(Math.round(depth * 40) * 100).toLocaleString("en-GB")} m`;
    tint();
  }
  on(window, "scroll", () => ((scrolled = before), (frame ||= requestAnimationFrame(sound))));

  // --- Materialise: a pane not yet reached is clear; it frosts over.
  const panes = [...every(GLASS)];
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) seen.delete(target);
      else {
        seen.add(target);
        delete target.dataset.glass;
      }
    }
    tint();
  });
  for (const pane of panes) {
    if (!calm.matches && pane.getBoundingClientRect().top > window.innerHeight) pane.dataset.glass = "off";
    watcher.observe(pane);
  }

  // --- Light: a pane is lit from where it is touched.
  let lit = null;
  function light(event) {
    const pane = event.target.closest?.(GLASS);
    if (lit && lit !== pane) for (const name of ["--lx", "--ly"]) lit.style.removeProperty(name);
    lit = pane;
    if (!pane) return;
    const box = pane.getBoundingClientRect();
    pane.style.setProperty("--lx", `${event.clientX - box.left}px`);
    pane.style.setProperty("--ly", `${event.clientY - box.top}px`);
  }

  // --- Sea sparkle: stirred open water gives a few brief lights.
  const flashes = new Set();
  let stirred = 0;
  const open = (event) => !calm.matches && !event.target.closest?.(`${GLASS}, a, button, input, select, label, dialog, .table-wrap, .tabs, .selection`);
  function flash(x, y, spread) {
    const one = document.createElement("span");
    one.className = "flash";
    one.ariaHidden = "true";
    one.dataset.glow = "abcd"[Math.floor(Math.random() * 4)];
    one.style.left = `${x + (Math.random() - 0.5) * spread}px`;
    one.style.top = `${y + (Math.random() - 0.5) * spread}px`;
    one.addEventListener("animationend", () => (flashes.delete(one), one.remove()));
    flashes.add(one);
    root.append(one);
  }
  on(root, "pointerdown", (event) => {
    light(event);
    if (open(event)) for (let i = 0; i < 9; i++) flash(event.clientX, event.clientY, 110);
  });
  on(root, "pointermove", (event) => {
    light(event);
    if (event.pointerType !== "mouse" || event.timeStamp - stirred < 70 || !open(event)) return;
    stirred = event.timeStamp;
    flash(event.clientX, event.clientY, 36);
  });

  // Animals swim on a still page: read tints again.
  const timer = calm.matches ? 0 : window.setInterval(tint, 500);
  sound();

  // --- Keeping up: two slow seconds close together, and the water goes lighter for good.
  let [judging, since, count, slow] = [0, 0, 0, 0];
  function judge(now) {
    // No frame for half a second is a hidden tab, not a slow device. Under reduced motion nothing
    // swims, so only frames of a scrolling page count.
    if (now - before > 500 || (calm.matches && now - scrolled > 500)) [since, count] = [now, 0];
    else count++;
    before = now;
    if (now - since >= 1000) {
      // A good second forgives half a bad one.
      slow = (count * 1000) / (now - since) < 45 ? slow + 1 : Math.max(0, slow - 0.5);
      [since, count] = [now, 0];
    }
    if (slow < 2) return void (judging = requestAnimationFrame(judge));
    root.dataset.water = "light";
    for (const stage of every("[data-object]")) stage.dataset.rest = "";
    clearInterval(timer);
  }
  judging = requestAnimationFrame(judge);

  return () => {
    stop.abort();
    watcher.disconnect();
    clearInterval(timer);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(judging);
    delete root.dataset.water;
    for (const stage of every("[data-object]")) delete stage.dataset.rest;
    for (const one of flashes) one.remove();
    for (const pane of panes) {
      delete pane.dataset.glass;
      delete pane.dataset.tint;
      for (const name of ["--lx", "--ly"]) pane.style.removeProperty(name);
    }
  };
}
