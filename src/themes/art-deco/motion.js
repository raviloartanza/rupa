// An entrance at night. The crest's lift dial follows the page from the street to the roof,
// and a link to a part of the page rides there in the lift: doors shut over the page, the
// needle swings to the floor, and they open on it. The bands between the parts and each fan
// open from the middle as they are reached. Under reduced motion a link is only a link,
// everything stands open, and the dial still says where the reader is.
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
  const floor = (top) => {
    const far = document.documentElement.scrollHeight - window.innerHeight;
    return String(far > 0 ? Math.min(Math.max(top / far, 0), 1).toFixed(3) : 0);
  };
  // While the doors are shut the needle is already on its way to the floor asked for.
  const rise = () => root.dataset.riding === "shut" || root.style.setProperty("--lift", floor(window.scrollY));
  on(window, "scroll", rise);
  on(window, "resize", rise);
  rise();

  // --- The ride. The doors shut, and only then is the link followed, by the browser itself:
  // the address, the history, and where the keyboard goes next are those of any link.
  const car = root.querySelector(".ride");
  let bound = null; // the link the lift is taking the reader to
  let arriving = false;
  const timers = [];
  const later = (run, after) => timers.push(setTimeout(run, after));
  function arrive() {
    const page = document.documentElement;
    page.style.scrollBehavior = "auto"; // no scrolling to watch: the doors open on the floor
    arriving = true;
    bound.click();
    arriving = false;
    root.dataset.riding = "open";
    rise();
    later(() => {
      delete root.dataset.riding;
      page.style.scrollBehavior = "";
    }, ms("--duration-move"));
  }
  root.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest?.('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      // A press with a key held opens a tab or a window, as it should.
      if (!car || !target || calm || arriving || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      bound = link;
      car.querySelector(".ride-floor").textContent = link.textContent;
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      root.style.setProperty("--lift", floor(target.getBoundingClientRect().top + window.scrollY - padding));
      if (root.dataset.riding === "shut") return; // the doors will open on this floor instead
      timers.splice(0).forEach(clearTimeout);
      root.dataset.riding = "shut";
      later(arrive, ms("--duration-move") + ms("--duration-quick"));
    },
    { signal: stop.signal },
  );

  // --- What waits to be reached: bands and fans that open once.
  // One already on the screen is left open, so that nothing shuts in front of the reader.
  const waiting = calm
    ? []
    : [...root.querySelectorAll("[data-divider], [data-fan], .panel-chart .chart")].filter((one) => one.getBoundingClientRect().top > window.innerHeight * 0.9);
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

  /** Bands and suns open by their own style; the blades of a chart turn out from upright,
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
    timers.forEach(clearTimeout);
    delete root.dataset.riding;
    document.documentElement.style.scrollBehavior = "";
    for (const one of waiting) delete one.dataset.shut;
    root.style.removeProperty("--lift");
  };
}
