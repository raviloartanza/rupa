// The carrier (docs/ARCHITECTURE.md, Flight): a box of the shell's layout that outlives the
// change of route and holds the one frame there is, as large as the window, and over it the
// film of the panel it grew from. It grows out of a panel and goes back into one on the
// compositor, so that a thread busy with loading the theme does not halt it. It is not React's:
// a frame moved in the document loads anew, so what holds it is made once and never moved.
import { readFromFrame, sentBy, type FromFrame, type ToFrame } from "../engine/messages";
import { shapeOf, type Box, type FlightClock } from "../motion/flight";
import "./carrier.css";

/** A panel's face, where the carrier starts or ends, and the picture it shows there. `under` is
    that picture in the flat page that flies along, which gives its place to the carrier. */
export type Face = { box: Box; radius: number; still: string; video: HTMLVideoElement | null; under?: Element | null };

/** As many steps as the path of a flight is given in: enough that no corner of it is seen. */
const STEPS = 48;
/** The last of the way back, by which the film has taken over from the page. */
const FILM = { from: 0.34, whole: 0.16 };
/** A frame that has said nothing for this long is shown as it is: it is broken, or nearly. */
const PATIENCE = 30_000;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const px = (value: number) => `${value}px`;

/** Puts an animation of a flight where it is on the flight's clock, standing or running as the
    clock does. */
export function drive(animation: Animation, clock: FlightClock, now: number) {
  const { at } = clock.state(now);
  if (clock.held) {
    animation.pause();
    animation.currentTime = at;
  } else {
    animation.playbackRate = clock.towards;
    animation.startTime = now - at / clock.towards;
  }
}

export type Carrier = ReturnType<typeof createCarrier>;

export function createCarrier(host: HTMLElement) {
  const make = (className: string, parent: HTMLElement) => parent.appendChild(Object.assign(document.createElement("div"), { className }));
  // Four boxes, each rounding one corner of what is seen, and each moved inside the one before.
  const boxes: HTMLElement[] = [];
  for (const corner of ["tl", "br", "tr", "bl"]) boxes.push(make(`carrier-box carrier-${corner}`, boxes.at(-1) ?? host));
  const body = make("carrier-body", boxes[3]);
  const page = make("carrier-page", body);
  const film = make("carrier-film", body);
  const picture = make("carrier-picture", film);
  film.setAttribute("aria-hidden", "true");

  type Held = { element: HTMLIFrameElement; slug: string; source: string; words: boolean; ready: boolean; guide?: boolean };
  let held: Held | null = null;
  /** The visitor has pressed, turned a wheel, or typed: the film goes as soon as it may. */
  let touched = false;
  /** The video taken from another, and where it goes back to. */
  let video: { element: HTMLVideoElement; home: Node | null } | null = null;
  /** `takeOver`: the movement by which the film comes to a page again, on a way turned back. */
  let flight: { clock: FlightClock; animations: Animation[]; done?: (towards: 1 | -1) => void; takeOver?: () => Animation } | null = null;
  let timer = 0;
  let patience = 0;
  /** A page that was there before the press takes the film's place once the panel is lifted. */
  let melting = 0;
  const heard = new Set<(message: FromFrame) => void>();

  /** Nothing covers the frame any more: its page is what is seen. */
  function uncovered() {
    delete host.dataset.bare;
    host.dataset.up = "";
  }

  const goingBack = () => flight?.clock.towards === -1;

  /** The film gives way to the page: over 240 ms, or at once. On the way back the film is
      what is coming, and stays. */
  function dismiss(atOnce = false) {
    if (goingBack()) return;
    host.dataset.film = atOnce ? "cut" : "gone";
    uncovered();
    window.clearTimeout(patience);
  }

  function tell(message: ToFrame) {
    held?.element.contentWindow?.postMessage(message, window.location.origin);
  }

  function listener(event: MessageEvent) {
    // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
    if (event.origin !== window.location.origin) return;
    const data = sentBy(event, window.location.origin, held?.element.contentWindow ?? null);
    const message = data && readFromFrame(data);
    if (!held || !message) return;
    if (message.type === "rupa:words" || message.type === "rupa:ready") {
      const first = !held.words;
      held.words = true;
      // The scene is built at once, and opens: nothing that the visitor follows waits for this
      // thread.
      if (first) {
        tell({ type: "rupa:go" });
        tell({ type: "rupa:open" });
      }
      if (message.type === "rupa:ready") held.ready = true;
      // Bare, the frame is shown with its words; a film gives way to the whole page, or to
      // the words where the visitor has asked for the page.
      if (host.dataset.bare !== undefined && !picture.childElementCount) uncovered();
      if (held.ready) dismiss();
      else if (touched) dismiss(true);
    } else if (message.type === "rupa:guide") held.guide = message.shown;
    else if (message.type === "rupa:touched") {
      touched = true;
      if (held.words) dismiss(true);
    }
    for (const hear of heard) hear(message);
  }
  window.addEventListener("message", listener);
  // A key pressed while the focus is still the shell's is a visitor's wish as much.
  const key = (event: KeyboardEvent) => {
    if (!held || event.key === "Escape" || event.ctrlKey || event.metaKey || event.altKey) return;
    touched = true;
    if (held.words) dismiss(true);
  };
  window.addEventListener("keydown", key);

  /** Puts the video taken for the film back where it was. */
  function giveBack() {
    if (!video) return;
    const { element, home } = video;
    video = null;
    if (home?.isConnected) home.appendChild(element);
    else element.remove();
  }

  /** The film of a panel: the picture it has now, and over it its video, which plays on. */
  function show(face: Face) {
    giveBack();
    picture.replaceChildren();
    const playing = face.video && face.video.readyState >= 2 ? face.video : null;
    if (playing) {
      // Drawn under it at once: a video moved in the page may be a frame late to show again.
      const snapshot = Object.assign(document.createElement("canvas"), { width: playing.videoWidth, height: playing.videoHeight });
      snapshot.getContext("2d")?.drawImage(playing, 0, 0);
      video = { element: playing, home: playing.parentNode };
      picture.append(snapshot, playing);
    } else picture.append(Object.assign(new Image(), { src: face.still, alt: "" }));
    Object.assign(film.style, { width: px(face.box.width), height: px(face.box.height) });
  }

  function halt() {
    window.clearTimeout(timer);
    window.clearTimeout(melting);
    for (const animation of [...(flight?.animations ?? []), ...host.getAnimations()]) animation.cancel();
    flight = null;
  }

  /** Grown, or gone in: the boxes and the page are as the window is, with nothing left moving.
      The film stays where the flight has put it until it is gone. */
  function rest() {
    for (const element of [...boxes, body]) {
      element.style.removeProperty("width");
      element.style.removeProperty("height");
    }
    delete host.dataset.radius;
  }

  /** A frame that nobody sees yet is reached by nobody: no key of the keyboard goes into it. */
  function seen(state: "full" | "flying" | "ahead") {
    host.dataset.state = state;
    host.inert = state === "ahead";
  }

  /** The frame is thrown away, and with it everything it was shown with. */
  function drop() {
    halt();
    held?.element.remove();
    held = null;
    touched = false;
    giveBack();
    picture.replaceChildren();
    window.clearTimeout(patience);
    rest();
    film.removeAttribute("style");
    delete host.dataset.state;
    delete host.dataset.film;
    delete host.dataset.bare;
    delete host.dataset.up;
    host.style.removeProperty("--carrier-ground");
  }

  /** Where the animations are on the clock of the flight, and which way they run. */
  function follow() {
    if (!flight) return;
    const { clock, animations } = flight;
    const now = performance.now();
    for (const animation of animations) drive(animation, clock, now);
    window.clearTimeout(timer);
    // A held flight comes to no end: it is turned to anew once its clock goes.
    if (clock.held) return;
    const arrive = () => {
      if (!flight) return;
      const left = flight.clock.end(performance.now()) - performance.now();
      if (left > 4) return void (timer = window.setTimeout(arrive, left));
      const { done } = flight;
      flight.done = undefined;
      const { towards } = flight.clock;
      if (towards === 1) {
        // The last keyframes of the boxes are the window itself; the film keeps its own.
        for (const animation of flight.animations) if ((animation.effect as KeyframeEffect).target !== film) animation.cancel();
        rest();
        seen("full");
      }
      done?.(towards);
    };
    timer = window.setTimeout(arrive, clock.end(now) - now);
  }

  return {
    get slug() {
      return held?.slug ?? null;
    },
    get frame() {
      return held?.element ?? null;
    },
    get full() {
      return host.dataset.state === "full";
    },
    get ready() {
      return !!held?.ready;
    },
    get words() {
      return !!held?.words;
    },

    /** The frame of a theme, made anew unless the one held is of it. */
    load(slug: string, source: string, title: string) {
      if (held?.slug === slug) return;
      drop_frame();
      const element = document.createElement("iframe");
      // Set before it is put in the page: a frame that is given an address later adds a step
      // to the history, which would be the way back's.
      element.src = source;
      element.title = title;
      held = { element, slug, source, words: false, ready: false };
      page.append(element);
      patience = window.setTimeout(() => dismiss(), PATIENCE);
    },

    tell,

    /** Hears what the frame says, and then what it had said already. */
    listen(hear: (message: FromFrame) => void) {
      heard.add(hear);
      queueMicrotask(() => {
        if (!heard.has(hear) || !held) return;
        if (held.words) hear({ type: held.ready ? "rupa:ready" : "rupa:words" });
        if (held.guide !== undefined) hear({ type: "rupa:guide", shown: held.guide });
      });
      return () => void heard.delete(hear);
    },

    /** In the window at once, with no flight: an address opened directly, the frame unseen
        until its words, and under a still until it is whole where there is one. */
    stand(still?: string) {
      seen("full");
      if (!held?.words) host.dataset.bare = "";
      if (still && !held?.ready) {
        picture.replaceChildren(Object.assign(new Image(), { src: still, alt: "" }));
        delete host.dataset.film;
      } else if (held?.words) dismiss(true);
    },

    /** Loading ahead: there, at the window's size, and seen by nobody. */
    ahead() {
      if (!held) return;
      seen("ahead");
      host.dataset.film = "cut";
    },

    /**
     * Flies between a panel's face and the window, along `clock`, which the canvas behind
     * follows too: out of the panel where it runs towards the window, into it where it runs
     * back. `around` is what stands about the panel and goes along, where the canvas does not.
     */
    fly(face: Face, clock: FlightClock, ground: string, done: (towards: 1 | -1) => void, around?: HTMLElement | null) {
      halt();
      rest();
      const out = clock.towards === 1;
      const win = { width: window.innerWidth, height: window.innerHeight };
      host.style.setProperty("--carrier-ground", ground);
      host.style.setProperty("--carrier-radius", px(face.radius));
      seen("flying");
      host.dataset.radius = "";
      delete host.dataset.bare;
      // The film is whole again: back, it comes in by its own movement; on the way in it gives
      // way once the page is whole.
      delete host.dataset.film;
      delete host.dataset.up;
      show(face);
      // Whole already, as loaded ahead: from the moment the carrier stands in the panel's place.
      if (out && held?.ready) melting = window.setTimeout(() => dismiss(), clock.lift);

      const shape = shapeOf(face.box, win, face.radius);
      const { lift, grow, curve } = clock;
      const total = lift + grow;
      // Held on the panel while it is lifted, then along the curve.
      const path = [{ offset: 0, p: 0 }, ...Array.from({ length: STEPS + 1 }, (_, i) => ({ offset: (lift + grow * (i / STEPS)) / total, p: curve(i / STEPS) }))];
      const shapes = path.map(({ offset, p }) => ({ offset, p, ...shape(p) }));
      const size = shapes[0].clips.size;
      for (const box of boxes) Object.assign(box.style, { width: px(size.width), height: px(size.height) });
      Object.assign(body.style, { width: px(win.width), height: px(win.height) });

      const at = (x: number, y: number) => `translate(${px(x)}, ${px(y)})`;
      const moves = (element: Element, keyframes: Keyframe[]) => element.animate(keyframes, { duration: total, fill: "both", easing: "linear" });
      const takeOver = () => moves(film, shapes.map(({ offset, p }) => ({ offset, opacity: clamp((FILM.from - p) / (FILM.from - FILM.whole)) })));
      const animations = [
        ...[...boxes, body].map((element, i) => moves(element, shapes.map(({ offset, clips }) => ({ offset, transform: at(clips.moves[i].x, clips.moves[i].y) })))),
        moves(page, shapes.map(({ offset, page }) => ({ offset, transform: `${at(page.x, page.y)} scale(${page.scale})` }))),
        moves(
          film,
          shapes.map(({ offset, film }) => ({ offset, transform: `${at(film.x, film.y)} scale(${film.scale})` })),
        ),
        // Unseen while the panel is lifted and straightened, which the canvas draws.
        moves(host, [
          { offset: 0, opacity: 0 },
          { offset: lift / total, opacity: 0 },
          { offset: lift / total, opacity: 1 },
          { offset: 1, opacity: 1 },
        ]),
      ];
      if (around) {
        // What stands around goes as the camera does: the panel's face is where the film is.
        const box = around.getBoundingClientRect();
        const middle = { x: face.box.x + face.box.width / 2, y: face.box.y + face.box.height / 2 };
        around.style.transformOrigin = "0 0";
        animations.push(
          moves(
            around,
            shapes.map(({ offset, film }) => {
              const x = film.x + (face.box.width * film.scale) / 2 - box.x - (middle.x - box.x) * film.scale;
              const y = film.y + (face.box.height * film.scale) / 2 - box.y - (middle.y - box.y) * film.scale;
              return { offset, transform: `${at(x, y)} scale(${film.scale})` };
            }),
          ),
        );
      }
      // The panel keeps its own shape on the way: seen under the carrier, it would be a second page.
      if (face.under)
        animations.push(
          moves(face.under, [
            { offset: 0, opacity: 1 },
            { offset: lift / total, opacity: 1 },
            { offset: lift / total, opacity: 0 },
            { offset: 1, opacity: 0 },
          ]),
        );
      if (!out) animations.push(takeOver());
      flight = { clock, animations, done, takeOver: out ? takeOver : undefined };
      follow();
    },

    /** The clock of the flight under way has been turned: the carrier turns with it. */
    turn(done: (towards: 1 | -1) => void) {
      if (!flight) return false;
      flight.done = done;
      // Turned back from a page that shows: the film comes to it again in the last of the way.
      if (goingBack() && flight.takeOver && host.dataset.film) {
        flight.animations.push(flight.takeOver());
        flight.takeOver = undefined;
        delete host.dataset.film;
      }
      follow();
      // And turned on again, a page that is whole has the window to itself.
      if (!goingBack() && held?.ready) dismiss();
      return true;
    },

    /** Under reduced motion, the whole page fades in, and out. */
    fade(to: 0 | 1, duration: number) {
      seen("full");
      dismiss(true);
      return host.animate([{ opacity: 1 - to }, { opacity: to }], { duration, fill: "both", easing: "linear" }).finished.then(
        () => {},
        () => {},
      );
    },

    drop,
    dispose() {
      drop();
      window.removeEventListener("message", listener);
      window.removeEventListener("keydown", key);
      host.replaceChildren();
    },
  };

  /** A frame of another theme gives way. */
  function drop_frame() {
    held?.element.remove();
    held = null;
    touched = false;
    delete host.dataset.up;
    window.clearTimeout(patience);
  }
}
