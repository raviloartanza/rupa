// The drive. What [data-turns] holds gets --steer (-1 to 1): from the [data-steer] range, or for as
// long as a [data-drag] area is dragged sideways. Scrolling drives: [data-speed] climbs, [data-km]
// adds up, the road in [data-road] runs faster, and --set (0 to 1, the share of the page read)
// takes the sun down. A [data-exit] waits far off until it is reached. Under reduced motion only
// the steering answers, and the sun holds until [data-dawn], the closing panel with a sun of its
// own, is reached: then it is down at once, so there is never one sun on top of the other.
// start() returns stop().

const CRUISE = 55; // km/h on the needle while nothing is scrolled
const TOP = 210;
const PIXELS_PER_KM = 400;

export function start(root) {
  const road = root.querySelector("[data-road]");
  // The application screen has no road, so there is nothing to drive.
  if (!road) return () => {};
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const listen = (target, type, listener) => target.addEventListener(type, listener, { signal: stop.signal, passive: true });
  const wheel = root.querySelector("[data-steer]");
  const needle = root.querySelector("[data-speed]");
  const clock = root.querySelector("[data-km]");
  const dawn = root.querySelector("[data-dawn]");
  let speed = CRUISE;
  let frame = 0;
  let seen = { y: window.scrollY, at: 0 };
  let grip = null; // where a drag began

  const steer = (value) => {
    for (const part of root.querySelectorAll("[data-turns]")) part.style.setProperty("--steer", value);
  };
  listen(wheel, "input", () => steer(wheel.value / 100));
  listen(root, "pointerdown", (event) => {
    if (!event.button && event.target.closest("[data-drag]") && !event.target.closest("a, button, input")) grip = event.clientX;
  });
  listen(window, "pointermove", (event) => {
    if (grip !== null) steer(Math.max(-1, Math.min(1, (event.clientX - grip) / (window.innerWidth / 4))));
  });
  // Let go, and the wheel comes back to where the range holds it.
  const release = () => {
    if (grip !== null) steer(wheel.value / 100);
    grip = null;
  };
  listen(window, "pointerup", release);
  listen(window, "pointercancel", release);

  function pace() {
    needle.textContent = Math.round(speed);
    // The road and the posts run at the needle's speed.
    for (const run of road.getAnimations({ subtree: true })) if (run.animationName) run.updatePlaybackRate(speed / CRUISE);
  }

  /** Once a frame while the car is faster than cruising: it eases back when the scrolling stops. */
  function ease(now) {
    const moved = Math.abs(window.scrollY - seen.y);
    const passed = Math.max(now - seen.at, 16);
    const target = Math.min(TOP, CRUISE + (moved / passed) * 90);
    // The same pull at any frame rate: quick to gather speed, slow to lose it.
    speed += (target - speed) * (1 - (target > speed ? 0.75 : 0.96) ** (passed / 16));
    seen = { y: window.scrollY, at: now };
    if (speed - CRUISE < 1 && !moved) speed = CRUISE;
    pace();
    frame = speed > CRUISE || moved ? requestAnimationFrame(ease) : 0;
  }

  function travel() {
    clock.textContent = (window.scrollY / PIXELS_PER_KM).toFixed(1);
    if (calm.matches) {
      // A little early: the dawn's sun stands above its panel.
      road.style.setProperty("--set", Number(dawn !== null && dawn.getBoundingClientRect().top < window.innerHeight * 1.2));
      return;
    }
    const length = document.documentElement.scrollHeight - window.innerHeight;
    road.style.setProperty("--set", length > 0 ? Math.min(1, window.scrollY / length) : 0);
    frame ||= requestAnimationFrame((now) => ((seen = { y: seen.y, at: now - 16 }), ease(now)));
  }
  listen(window, "scroll", travel);
  travel();

  // Only what is still below the window waits to be reached.
  const signs = calm.matches ? [] : [...root.querySelectorAll("[data-exit]")].filter((one) => one.getBoundingClientRect().top > window.innerHeight);
  const reached = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        reached.unobserve(target);
        target.dataset.exit = "near";
      }
    },
    { rootMargin: "0px 0px -18% 0px" },
  );
  for (const sign of signs) {
    sign.dataset.exit = "far";
    reached.observe(sign);
  }

  return () => {
    stop.abort();
    cancelAnimationFrame(frame);
    reached.disconnect();
    for (const sign of signs) sign.dataset.exit = "";
  };
}
