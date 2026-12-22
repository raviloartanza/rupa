// Everything here has weight. A press sinks a block into its own shadow (the stylesheet) and
// shoves the blocks beside it: whatever is pressed inside [data-shove] pushes its neighbours
// away from itself, and they spring back. A block marked [data-thud] hangs above its place until
// it is reached, then drops. The button marked [data-quake] shoves every block on the page at
// once. The band of words moves only when the page is scrolled, a jolt at a time. Only
// `translate` and `rotate` move, so nothing is ever laid out again.
// Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  // A time token in milliseconds: a build tool may write 320ms as .32s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };

  // --- Shoving. A move is measured in drops, the height a block stands off the page. On a
  // screen of work, the menu, the figures, and the tabs shove each other too.
  const BLOCKS = "[data-shove] > *, .app-menu > li, .figures > *, .tabs > *";
  const moved = new Set();
  let back = 0;
  const settle = () => {
    for (const block of moved) for (const axis of ["x", "y"]) block.style.removeProperty(`--shove-${axis}`);
    moved.clear();
  };
  const shove = (block, x, y) => {
    block.style.setProperty("--shove-x", `calc(var(--neobrutalism-drop) * ${x.toFixed(2)})`);
    block.style.setProperty("--shove-y", `calc(var(--neobrutalism-drop) * ${y.toFixed(2)})`);
    moved.add(block);
    clearTimeout(back);
    back = setTimeout(settle, ms("--duration-quick") + ms("--duration-press"));
  };
  const centre = (element) => {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  // The nearer a neighbour, the harder it is pushed, straight away from what was pressed.
  const push = (event) => {
    const block = !calm.matches && event.target.closest?.(BLOCKS);
    if (!block) return;
    const [x, y] = centre(block);
    // Every neighbour is measured before any is moved.
    const neighbours = [...block.parentElement.children].filter((other) => other !== block).map((other) => [other, ...centre(other)]);
    for (const [other, ox, oy] of neighbours) {
      const far = Math.hypot(ox - x, oy - y) || 1;
      const force = 4 / (1 + far / 200);
      shove(other, ((ox - x) / far) * force, ((oy - y) / far) * force);
    }
  };
  on(root, "pointerdown", push);
  on(root, "keydown", (event) => (event.key === "Enter" || event.key === " ") && push(event));
  on(root, "click", (event) => {
    if (calm.matches || !event.target.closest("[data-quake]")) return;
    // Each block its own way, and the same way every time.
    root.querySelectorAll(".landing [data-shove] > *, .landing .title, .layer").forEach((block, at) => shove(block, Math.sin(at * 7.3) * 3, Math.cos(at * 4.7) * 2));
  });

  // --- Drops: each block once, as it is reached.
  const hanging = calm.matches ? [] : [...root.querySelectorAll("[data-thud]")];
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        target.dataset.thud = "down";
      }
    },
    { threshold: 0.5 },
  );
  for (const block of hanging) {
    block.dataset.thud = "up";
    reached.observe(block);
  }

  // --- The band. It holds its words three times over, so a third of it can roll out of sight.
  const band = root.querySelector(".ticker-line");
  const roll = () => {
    if (!band || calm.matches) return;
    const jolt = Math.round(window.scrollY / 48) * 32;
    band.style.setProperty("--ticker", `${-(jolt % (band.scrollWidth / 3))}px`);
  };
  on(window, "scroll", roll);

  return () => {
    stop.abort();
    reached.disconnect();
    clearTimeout(back);
    settle();
    for (const block of hanging) block.dataset.thud = "";
    band?.style.removeProperty("--ticker");
  };
}
