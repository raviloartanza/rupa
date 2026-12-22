// An entrance at night. The crest's lift dial follows the page from the street to the roof,
// the doors between the parts draw apart as they are reached, and each fan opens from the
// middle, blade after blade. Under reduced motion the doors stand open and the fans are open;
// the dial still says where the reader is.
// Call start(document.body) once the page is drawn; it returns stop().

export function start(root) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = new AbortController();
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  // A time token in milliseconds: a build tool may write 1600ms as 1.6s.
  const ms = (name) => {
    const value = getComputedStyle(root).getPropertyValue(name).trim();
    return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000) || 0;
  };
  const ease = () => getComputedStyle(root).getPropertyValue("--ease-out").trim() || "ease-out";

  // --- The lift: --lift runs from 0 at the entrance to 1 at the roof.
  const rise = () => {
    const far = document.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty("--lift", String(far > 0 ? Math.min(Math.max(window.scrollY / far, 0), 1).toFixed(3) : 0));
  };
  on(window, "scroll", rise);
  on(window, "resize", rise);
  rise();

  // --- What waits to be reached: doors that open once, and fans that open once.
  // A door that is already on the screen is left open, so that nothing shuts in front of the reader.
  const waiting = calm
    ? []
    : [...root.querySelectorAll("[data-doors], [data-fan], .panel-chart .chart")].filter((one) => one.getBoundingClientRect().top > window.innerHeight * 0.9);
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        open(target);
      }
    },
    { threshold: 0.35 },
  );
  for (const one of waiting) {
    one.dataset.shut = "";
    reached.observe(one);
  }

  /** Doors part and suns unfold by their own style; the blades of a chart turn out from upright,
   * the middle ones first. */
  function open(one) {
    delete one.dataset.shut;
    const timing = { duration: ms("--duration-scene"), easing: ease(), fill: "backwards" };
    for (const blade of one.querySelectorAll("[data-turn]")) {
      const turn = Number(blade.dataset.turn);
      blade.animate([{ transform: `rotate(${-turn}deg)`, opacity: 0 }, { transform: "rotate(0deg)", opacity: 1 }], { ...timing, delay: Math.abs(turn) * 2 });
    }
    for (const bar of one.querySelectorAll(".chart-bar")) bar.animate([{ scale: "1 0" }, { scale: "1 1" }], timing);
  }

  return () => {
    stop.abort();
    reached.disconnect();
    for (const one of waiting) delete one.dataset.shut;
    root.style.removeProperty("--lift");
  };
}
