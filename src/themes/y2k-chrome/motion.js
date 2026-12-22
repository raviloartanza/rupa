// Liquid metal behaves like a liquid. Inside [data-pool], every [data-drop] that is pressed
// (aria-pressed) or carried joins [data-core] by a neck of metal, drawn into the two
// [data-liquid] paths while the drops themselves are moved by the stylesheet. The reflection on
// every mirror follows the pointer (--mx and --my, 0 to 1 across it), and a highlight sweeps
// [data-sweep] when it arrives and when it is pointed at. Under reduced motion nothing sweeps
// or travels: the metal is drawn again at each change. start() returns stop().

// What mirrors: on the landing page what asks for it, on a screen of work its frame and keys.
const MIRRORS = "[data-mirror], .app-nav, .button-primary, .toast";

/** A circle as a path. */
const round = ({ x, y, r }) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** The neck between two balls of liquid: two curves that leave each along its tangent. */
function neck(a, b, reach) {
  const far = Math.hypot(b.x - a.x, b.y - a.y);
  if (far > a.r + b.r + reach || far <= Math.abs(a.r - b.r)) return "";
  const bite = (one, other) => (far < a.r + b.r ? Math.acos((one * one + far * far - other * other) / (2 * one * far)) : 0);
  const [u, v] = [bite(a.r, b.r), bite(b.r, a.r)];
  const along = Math.atan2(b.y - a.y, b.x - a.x);
  const spread = Math.acos((a.r - b.r) / far);
  const at = (from, angle, length) => ({ x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length });
  const first = u + (spread - u) / 2;
  const second = Math.PI - v - (Math.PI - v - spread) / 2;
  const points = [at(a, along + first, a.r), at(a, along - first, a.r), at(b, along + second, b.r), at(b, along - second, b.r)];
  // The further apart, the longer the handles, and the thinner the neck.
  const hold = Math.min(1.2, Math.hypot(points[0].x - points[2].x, points[0].y - points[2].y) / (a.r + b.r)) * Math.min(1, (far * 2) / (a.r + b.r));
  const turn = Math.PI / 2;
  const handles = [at(points[0], along + first - turn, a.r * hold), at(points[1], along - first + turn, a.r * hold), at(points[2], along + second + turn, b.r * hold), at(points[3], along - second - turn, b.r * hold)];
  const xy = ({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${xy(points[0])}C${xy(handles[0])} ${xy(handles[2])} ${xy(points[2])}L${xy(points[3])}C${xy(handles[3])} ${xy(handles[1])} ${xy(points[1])}Z`;
}

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener, capture = false) => target.addEventListener(type, listener, { signal: stop.signal, capture });

  // --- The reflection, once a frame at most.
  let pointer = null;
  let look = 0;
  on(window, "pointermove", (event) => {
    if (calm.matches || event.pointerType !== "mouse") return;
    pointer = event;
    look ||= requestAnimationFrame(() => {
      look = 0;
      for (const mirror of root.querySelectorAll(MIRRORS)) {
        const box = mirror.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight || !box.width) continue;
        const across = (at, from, size) => Math.min(1.5, Math.max(-0.5, (at - from) / size)).toFixed(3);
        mirror.style.setProperty("--mx", across(pointer.clientX, box.left, box.width));
        mirror.style.setProperty("--my", across(pointer.clientY, box.top, box.height));
      }
    });
  });

  // --- The sweep. The stylesheet runs it for as long as the attribute stands.
  const sweep = (part) => !calm.matches && part.setAttribute("data-sweeping", "");
  on(root, "pointerover", (event) => {
    const part = event.target.closest("[data-sweep], .button-primary, .figure");
    if (part && !part.contains(event.relatedTarget)) sweep(part);
  });
  on(root, "animationend", (event) => event.animationName === "sweep" && event.target.removeAttribute("data-sweeping"));
  const arrived = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      arrived.unobserve(target);
      sweep(target);
    }
  });
  for (const part of root.querySelectorAll("[data-sweep]")) arrived.observe(part);

  // --- The pool.
  const pool = root.querySelector("[data-pool]");
  // A time token in milliseconds: a build tool may write 700ms as .7s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };
  let frame = 0;
  let until = 0;
  let hand = null; // the drop being carried
  let carried = null;

  function draw() {
    const box = pool.getBoundingClientRect();
    const ball = (part) => {
      const own = part.getBoundingClientRect();
      return { x: own.left + own.width / 2 - box.left, y: own.top + own.height / 2 - box.top, r: own.width / 2 };
    };
    const core = ball(pool.querySelector("[data-core]"));
    let [balls, necks] = [round(core), ""];
    for (const drop of pool.querySelectorAll("[data-drop]")) {
      const one = ball(drop);
      balls += round(one);
      // A drop that belongs, or is in the hand, holds on further than one that is only near.
      const holds = drop.getAttribute("aria-pressed") === "true" || drop === hand?.drop;
      necks += neck(core, one, holds ? one.r * 1.6 : 0);
    }
    pool.querySelector('[data-liquid="drops"]').setAttribute("d", balls);
    pool.querySelector('[data-liquid="necks"]').setAttribute("d", necks);
    // From here the metal is drawn, and the parts above it let it show through.
    pool.dataset.liquid = "";
  }

  /** The metal is drawn every frame for as long as a drop may still be on its way. */
  function flow(now) {
    draw();
    frame = now < until ? requestAnimationFrame(flow) : 0;
  }
  function wake() {
    // A drop springs past its place and back, for about twice the time of a move.
    until = performance.now() + (calm.matches ? 0 : ms("--duration-move") * 2);
    frame ||= requestAnimationFrame(flow);
  }
  // It reports once as soon as it watches, which draws the pool the first time.
  const resized = new ResizeObserver(wake);
  // Whatever pours a drop or takes it back, a press, a key, or the page itself, shows here.
  const changed = new MutationObserver(wake);

  if (pool) {
    resized.observe(pool);
    changed.observe(pool, { subtree: true, attributeFilter: ["aria-pressed"] });

    on(pool, "pointerdown", (event) => {
      const drop = event.target.closest("[data-drop]");
      if (!drop || event.button) return;
      drop.setPointerCapture(event.pointerId);
      hand = { drop, x: event.clientX, y: event.clientY, far: false };
    });
    on(pool, "pointermove", (event) => {
      if (!hand) return;
      const [x, y] = [event.clientX - hand.x, event.clientY - hand.y];
      hand.far ||= Math.hypot(x, y) > 8;
      if (!hand.far) return;
      hand.drop.dataset.held = "";
      hand.drop.style.translate = `${x}px ${y}px`;
      wake();
    });
    const release = () => {
      if (!hand) return;
      const { drop, far } = hand;
      hand = null;
      if (!far) return; // a plain press, which the page answers itself
      const [one, core] = [drop, pool.querySelector("[data-core]")].map((part) => part.getBoundingClientRect());
      const inside = Math.hypot(one.x + one.width / 2 - core.x - core.width / 2, one.y + one.height / 2 - core.y - core.height / 2) < (core.width + one.width / 2) / 2;
      drop.style.translate = "";
      delete drop.dataset.held;
      if (inside !== (drop.getAttribute("aria-pressed") === "true")) drop.click();
      // The press a mouse ends a carry with says nothing more.
      carried = drop;
      setTimeout(() => (carried = null));
      wake();
    };
    on(pool, "pointerup", release);
    on(pool, "pointercancel", release);
    on(root, "click", (event) => {
      if (carried && event.detail && carried.contains(event.target)) event.stopPropagation();
    }, true);
  }

  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(look);
    for (const watcher of [arrived, resized, changed]) watcher.disconnect();
    if (pool) delete pool.dataset.liquid;
  };
}
