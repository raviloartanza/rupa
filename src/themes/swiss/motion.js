// The grid shows itself while the visitor acts, what is re-ordered travels to its new field
// along one axis and then the other, the landing page's links scroll at one speed, what
// carries data-slide comes in along x once, and what carries data-arrive when it is added. Call start(document.body) once the page is drawn; it
// returns stop().

// What may change fields: a module of the programme, a figure, a row of a table.
const MOVERS = "[data-field], tbody tr, .figure";

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const on = (target, type, listener, capture = false) => target.addEventListener(type, listener, { signal: stop.signal, capture, passive: type !== "click" });
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  // A time token in milliseconds: a build tool may write 300ms as .3s.
  const ms = (name) => {
    const value = token(name);
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };

  // --- The grid: its lines are drawn by the stylesheet while the body says "acting".
  let hold = 0;
  const act = (event) => {
    // A modifier held alone does nothing to the page.
    if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
    document.body.dataset.acting = "";
    clearTimeout(hold);
    hold = setTimeout(() => delete document.body.dataset.acting, ms("--duration-hold"));
  };
  for (const type of ["pointermove", "pointerdown", "keydown", "scroll"]) on(window, type, act);

  // --- From field to field: note where things stand before a change, then walk them over.
  let before = new Map();
  const note = () => {
    before = new Map(calm.matches ? [] : [...root.querySelectorAll(MOVERS)].map((element) => [element, element.getBoundingClientRect()]));
  };
  for (const type of ["click", "input", "change"]) on(root, type, note, true);
  const slide = (element) => element.animate([{ translate: "-4rem 0" }, { translate: "0 0" }], { duration: ms("--duration-scene"), easing: token("--ease-out") });
  const moved = new MutationObserver((changes) => {
    for (const added of calm.matches ? [] : changes.flatMap((change) => [...change.addedNodes])) if (added.matches?.("[data-arrive]")) slide(added);
    for (const [element, from] of before) {
      if (!element.isConnected) continue;
      const to = element.getBoundingClientRect();
      const [x, y] = [from.left - to.left, from.top - to.top];
      if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
      // Across first, then down: never on a slant.
      element.animate([{ translate: `${x}px ${y}px` }, { translate: `0px ${y}px` }, { translate: "0px 0px" }], { duration: ms("--duration-move"), easing: token("--ease-out") });
    }
    before = new Map();
  });
  moved.observe(root, { childList: true, subtree: true });

  // --- A link of the landing page scrolls to its section at one even speed.
  let scrolling = 0;
  const halt = () => cancelAnimationFrame(scrolling);
  for (const type of ["wheel", "touchstart", "pointerdown"]) on(window, type, halt);
  on(root, "click", (event) => {
    const link = event.target.closest('.landing a[href^="#"]');
    const section = link && root.querySelector(link.getAttribute("href"));
    if (!section) return;
    event.preventDefault();
    halt();
    const from = window.scrollY;
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
    const end = Math.min(section.getBoundingClientRect().top + from - margin, document.documentElement.scrollHeight - window.innerHeight);
    const time = calm.matches ? 0 : ms("--duration-scene");
    const began = performance.now();
    const step = (now) => {
      const part = time ? Math.min(1, Math.max(0, (now - began) / time)) : 1;
      window.scrollTo({ top: from + (end - from) * part, behavior: "instant" });
      if (part < 1) scrolling = requestAnimationFrame(step);
      else if (!event.detail) {
        // A keyboard goes on from where the screen went.
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
    };
    step(began);
  });

  // --- What carries data-slide arrives along x, once.
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        slide(target);
      }
    },
    { threshold: 0.2 },
  );
  if (!calm.matches) for (const element of root.querySelectorAll("[data-slide]")) seen.observe(element);

  return () => {
    stop.abort();
    moved.disconnect();
    seen.disconnect();
    clearTimeout(hold);
    halt();
    delete document.body.dataset.acting;
  };
}
