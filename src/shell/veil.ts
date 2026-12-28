// The dark between the gallery and a theme's page (DESIGN.md, Into the theme): one veil over the
// whole window, moved by its opacity alone, which the compositor carries on while the thread is
// busy with the theme. Should the dark last, the theme's name comes in the middle of it, and
// on the way in, in the end, a way back. Made once and not React's: it outlives the pages.
import { CURVE } from "../motion/names";
import "./veil.css";

/** The dark that lasts this long, in ms, says whose it is. */
const NAMED_AFTER = 1000;
/** Once begun to come, the name is seen at least this long. */
const NAME_STAYS = 500;
/** Nobody is locked in: after this long a way back stands under the name. */
const OFFERED_AFTER = 10_000;

export type Veil = ReturnType<typeof createVeil>;

export function createVeil() {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement) => parent.appendChild(Object.assign(document.createElement(tag), { className }));
  const host = make("div", "veil", document.body);
  host.hidden = true;
  const middle = make("div", "veil-middle", host);
  const name = make("p", "veil-name type-title", middle);
  name.setAttribute("role", "status");
  make("span", "veil-line", middle).setAttribute("aria-hidden", "true");
  const back = make("a", "veil-back type-body", middle);
  Object.assign(back, { href: "/", textContent: "Back to the gallery", hidden: true });
  // As Escape does, which the page under the dark answers in its own way.
  back.addEventListener("click", (event) => {
    event.preventDefault();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  });

  let timers: number[] = [];
  /** When the name began to come. */
  let named = 0;
  const stop = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  };
  const hush = () => {
    stop();
    named = 0;
    delete host.dataset.named;
    name.textContent = "";
    back.hidden = true;
  };

  /** To `to` from as dark as it is: in less time, the less there is to go. It falls softly, both
      ways about alike, and lifts as things arrive. */
  function fade(to: 0 | 1, duration: number, delay = 0) {
    const from = host.hidden ? 0 : Number(getComputedStyle(host).opacity);
    for (const one of host.getAnimations()) one.cancel();
    host.hidden = false;
    // Lifting, it takes no press: the page under it answers from the first moment.
    host.toggleAttribute("data-opening", !to);
    host.style.opacity = `${to}`;
    const animation = host.animate([{ opacity: from }, { opacity: to }], { duration: duration * Math.abs(to - from), delay: from ? 0 : delay, easing: `cubic-bezier(${to ? CURVE.travel : CURVE.settle})`, fill: "backwards" });
    return animation.finished.then(
      () => true,
      () => false,
    );
  }

  return {
    colour(value: string) {
      host.style.backgroundColor = value;
    },
    /** Resolves with whether it got there: false where it was turned on its way. */
    close: (duration: number, delay = 0) => fade(1, duration, delay),
    /** The name and all leave with the dark. */
    async open(duration: number) {
      stop();
      const lifted = await fade(0, duration);
      if (lifted) {
        hush();
        host.hidden = true;
      }
      return lifted;
    },
    /** While the dark is whole and something is waited for. */
    wait(title: string, offer: boolean) {
      hush();
      timers.push(
        window.setTimeout(() => {
          named = performance.now();
          name.textContent = title;
          host.dataset.named = "";
        }, NAMED_AFTER),
      );
      if (offer) timers.push(window.setTimeout(() => (back.hidden = false), OFFERED_AFTER));
    },
    /** What was waited for is there: resolves once the name, if it has begun to come, has been
        seen long enough. None begins from now. */
    seen() {
      stop();
      return new Promise<void>((done) => window.setTimeout(done, named ? named + NAME_STAYS - performance.now() : 0));
    },
    hush,
    /** Gone at once. */
    cut() {
      hush();
      for (const one of host.getAnimations()) one.cancel();
      host.hidden = true;
    },
  };
}
