// The drawing measures itself. Every element marked data-measure carries its real width and
// height as dimension lines, redrawn whenever it changes size. Whatever the pointer or the
// keyboard is on is measured too, in the same way. A view first reached is drawn: the pen runs
// round it, its own lines draw themselves, and only then do the dimensions appear.
// Under reduced motion the dimensions are there, and nothing moves.
// Call start(document.body) once the page is drawn; it returns stop().

/** What is measured while it is pointed at or holds the focus. */
const TOUCHED = ".button, .chip, .tab, .input, .select, .card, .app-link, .stage, .parts";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  // A time token in milliseconds: a build tool may write 1400ms as 1.4s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };
  const ease = () => getComputedStyle(root).getPropertyValue("--ease-out").trim() || "ease-out";

  // --- Dimension lines: one layer over the page, which takes no pointer.
  const layer = document.createElement("div");
  layer.className = "dims";
  layer.setAttribute("aria-hidden", "true");
  root.append(layer);

  /** A dimension line with its figure: where it starts, and how long the thing is. */
  function line(kind, x, y, length) {
    const one = document.createElement("span");
    one.className = `dim ${kind}`;
    one.style.left = `${x}px`;
    one.style.top = `${y}px`;
    one.style.width = `${length}px`;
    const figure = document.createElement("b");
    figure.textContent = String(Math.round(length));
    one.append(figure);
    return one;
  }

  /** The width above the thing, the height at its left where the margin has room for it. */
  function dimensions(target) {
    const box = target.getBoundingClientRect();
    if (box.width < 24 || box.height < 16) return [];
    const [x, y] = [box.left + window.scrollX, box.top + window.scrollY];
    const lines = [line("dim-w", x, Math.max(8, y - 9), box.width)];
    if (x >= 22 && box.height >= 40) lines.push(line("dim-h", x - 10, y + box.height, box.height));
    return lines;
  }

  let touched = null;
  let frame = 0;
  const waiting = new Set(); // views the pen has not finished
  function draw() {
    frame = 0;
    const standing = [...root.querySelectorAll("[data-measure]")].filter((one) => one !== touched && ![...waiting].some((view) => view.contains(one)));
    layer.replaceChildren(...standing.flatMap(dimensions), ...(touched?.isConnected ? dimensions(touched) : []));
  }
  const redraw = () => (frame ||= requestAnimationFrame(draw));

  const sized = new ResizeObserver(redraw);
  sized.observe(root);
  for (const one of root.querySelectorAll("[data-measure]")) sized.observe(one);
  void document.fonts.ready.then(redraw);

  // --- Measured by hand: what is pointed at, or holds the focus.
  const touch = (event) => {
    const next = event.target.closest?.(TOUCHED);
    const found = next && !next.closest("dialog") ? next : null;
    if (found === touched) return;
    touched = found;
    redraw();
  };
  on(root, "pointerover", touch);
  on(root, "pointerdown", touch);
  on(root, "focusin", touch);
  on(document, "scroll", () => touched && redraw());

  // --- The pen.
  const views = calm ? [] : [...root.querySelectorAll("[data-draw], .panel")];
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        trace(target);
      }
    },
    { threshold: 0.2 },
  );
  for (const view of views) {
    waiting.add(view);
    reached.observe(view);
  }

  /** The pen runs once round the view and along every outline drawn in it. */
  function trace(view) {
    const timing = { duration: ms("--duration-scene"), easing: ease() };
    const ns = "http://www.w3.org/2000/svg";
    const sheet = document.createElementNS(ns, "svg");
    sheet.setAttribute("class", "trace");
    sheet.setAttribute("aria-hidden", "true");
    const edge = document.createElementNS(ns, "rect");
    for (const [name, value] of Object.entries({ width: "100%", height: "100%", pathLength: "1", "stroke-dasharray": "1" })) edge.setAttribute(name, value);
    sheet.append(edge);
    view.dataset.pen = "";
    view.append(sheet);
    for (const outline of view.querySelectorAll(".gear-face, .gear-dim")) {
      outline.setAttribute("pathLength", "1");
      outline.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], timing).finished.then(
        () => outline.removeAttribute("pathLength"),
        () => {},
      );
    }
    edge.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], timing).finished.then(
      () => {
        sheet.remove();
        delete view.dataset.pen;
        waiting.delete(view);
        draw();
        for (const one of layer.children) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms("--duration-move"), easing: ease() });
      },
      () => {},
    );
  }

  redraw();

  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
    sized.disconnect();
    reached.disconnect();
    layer.remove();
    for (const view of views) delete view.dataset.pen;
    for (const sheet of root.querySelectorAll(".trace")) sheet.remove();
  };
}
