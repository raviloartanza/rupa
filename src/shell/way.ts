// The way into a theme and out of it (docs/ARCHITECTURE.md, Flight): one flight at a time, on
// one clock that the carrier and the canvas both follow, turned back from wherever it is. The
// gallery asks for the way in, a theme's page and the browser's own buttons for the way back.
import type { CanvasHandle } from "../canvas/types";
import { createFlightClock, curveOf, type FlightClock } from "../motion/flight";
import { CURVE, DURATION } from "../motion/names";
import { trace, tracing } from "../meter";
import { drive, type Carrier, type Face } from "./carrier";

export type Entering = {
  slug: string;
  /** The frame's address, which says that the theme is come to from the gallery. */
  source: string;
  title: string;
  /** The ground of the look, which the room turns to. */
  ground: string;
  /** The panel of the flat page, where the canvas does not stand, and the page itself. */
  panel?: HTMLElement | null;
  page?: HTMLElement | null;
};

type Trip = {
  theme: Entering;
  clock: FlightClock;
  face: Face;
  /** The canvas goes along: its own flight, along the same clock. */
  canvas: Promise<unknown>;
  /** The picture of the flat page that flies with its panel, taken away once it has landed. */
  copy?: HTMLElement;
  /** Told whether the address is to change. */
  route?: (go: boolean) => void;
  routing: number;
  arrived: (() => void)[];
};

const travel = curveOf(CURVE.travel);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** What a change of mode and the way into a theme are under reduced motion (DESIGN.md). */
const FADE = 120;
/** A frame that has said nothing for this long is shown as it is. */
const PATIENCE = 30_000;
/** A frame is late once it has taken half as long again as one of sixty a second. */
const LATE = 25;

const clockFrom = (towards: 1 | -1, held = false) =>
  createFlightClock({ now: performance.now(), lift: DURATION.press * 1000, grow: DURATION.fly * 1000, curve: travel, towards, held });

/** A panel of the flat page as the carrier takes its place. */
function faceOfPanel(panel: HTMLElement): Face {
  const box = panel.querySelector<HTMLElement>(".picture-box") ?? panel;
  const { x, y, width, height } = box.getBoundingClientRect();
  const image = box.querySelector("img");
  return {
    box: { x, y, width, height },
    radius: parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0,
    still: image?.currentSrc || image?.src || "",
    video: box.querySelector<HTMLVideoElement>("video[data-moving]"),
    under: box,
  };
}

/** The flat page as it stands on the screen, so that it can fly with its panel while the page
    that comes takes its place: nothing of it is read or pressed. */
function copyOf(page: HTMLElement) {
  const { left, top, width } = page.getBoundingClientRect();
  const copy = page.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".navbar, .foot, dialog").forEach((one) => one.remove());
  const videos = page.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((video, i) => {
    const playing = videos[i];
    if (!playing || playing.readyState < 2) return video.remove();
    const picture = Object.assign(document.createElement("canvas"), { width: playing.videoWidth, height: playing.videoHeight });
    picture.getContext("2d")?.drawImage(playing, 0, 0);
    Object.assign(picture.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "cover" });
    video.replaceWith(picture);
  });
  copy.removeAttribute("data-flying");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  copy.classList.add("around");
  Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  document.body.append(copy);
  page.style.visibility = "hidden";
  return copy;
}

export type Way = ReturnType<typeof createWay>;

export function createWay({ carrier, held, canvas }: { carrier: () => Carrier; held: () => Carrier | null; canvas: () => CanvasHandle | null }) {
  let trip: Trip | null = null;
  /** The way in that waits for the whole page, under reduced motion. */
  let waiting: (() => void) | null = null;
  /** The ground of the last theme's page. */
  let ground = "";
  /** Asks for the frame of the way in, while that is still to be done. */
  let wanted: (() => void) | null = null;
  /** The flat page's room turning to the theme's ground, under the page. */
  let turning: { under: HTMLElement; animation: Animation } | null = null;
  /** The flat page that has been hidden behind its copy, or set flying. */
  let flat: HTMLElement | null = null;
  /** How far down the flat page was left. */
  let left: number | null = null;
  /** Stops waiting for a frame loaded ahead, to set it to rest. */
  let unwatch = () => {};

  /** The room of the flat page goes along the clock of the flight. */
  function follow(clock: FlightClock) {
    if (turning) drive(turning.animation, clock, performance.now());
  }

  /**
   * The way back sets out once the gallery has drawn itself: woken, it may be long over its first
   * picture, and the carrier, which the compositor carries on meanwhile, would be at its panel
   * before the gallery had made the place for it.
   */
  function setOut(clock: FlightClock) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (trip?.clock !== clock) return;
        clock.go(performance.now());
        follow(clock);
        carrier().turn(arrived);
      }),
    );
  }

  function turnGround(colour: string, clock: FlightClock) {
    const under = Object.assign(document.createElement("div"), { className: "around-ground" });
    under.style.background = colour;
    document.body.append(under);
    const total = clock.lift + clock.grow;
    const animation = under.animate([{ opacity: 0 }, { opacity: 1, offset: clock.lift / total }, { opacity: 1 }], { duration: total, fill: "both" });
    turning = { under, animation };
    follow(clock);
  }

  /** What flew about the panel of the flat page is taken away, and the page is as it was. */
  function clear() {
    turning?.under.remove();
    turning = null;
    trip?.copy?.remove();
    if (flat) {
      flat.style.removeProperty("visibility");
      flat.style.removeProperty("transform-origin");
    }
    flat = null;
  }

  /** The frame's loading holds the thread: it begins once the panel is lifted and the room has
      turned, and that has been drawn, or once the flight has landed, should that come first, as
      on a slow device. Turned back, it is not asked for. Loaded ahead, it is there already. */
  function load({ slug, source, title }: Entering, after: number) {
    const ask = () => {
      if (wanted !== ask) return;
      wanted = null;
      carrier().load(slug, source, title);
    };
    wanted = ask;
    window.setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(ask)), after);
  }

  const finish = (done: Trip) => {
    for (const tell of done.arrived.splice(0)) tell();
  };

  function arrived(towards: 1 | -1) {
    const done = trip;
    if (!done) return;
    if (towards === 1) {
      wanted?.();
      carrier().tell({ type: "rupa:pause", paused: false });
      clear();
      trip = null;
      finish(done);
      return;
    }
    // Out: the canvas draws its panel again before the carrier is taken from over it.
    void done.canvas.then(() =>
      requestAnimationFrame(() => {
        if (trip !== done || done.clock.towards !== -1) return;
        clear();
        trip = null;
        carrier().drop();
        finish(done);
      }),
    );
  }

  /** The flat page back where it was left, before its panel is looked for: the browser scrolls
      it there only after. Never left from here, the panel is brought into the window. */
  function bringBack(panel: HTMLElement) {
    if (left !== null) window.scrollTo({ top: left, behavior: "instant" });
    const { top, bottom } = panel.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) panel.scrollIntoView({ block: "center", behavior: "instant" });
  }

  /** Resolves once the flight under way, if any, has arrived. */
  const landed = () => (trip ? new Promise<void>((done) => trip!.arrived.push(done)) : Promise.resolve());

  /** What the owner reads from a device of their own (`?trace`, on a staging address). */
  function time(slug: string) {
    if (!tracing(window.location.hostname, window.location.search)) return;
    const from = performance.now();
    let [words, whole, grown, late, longest, last, told] = [0, 0, 0, 0, 0, from, false];
    const since = () => Math.round(performance.now() - from);
    const stop = carrier().listen((message) => {
      if (message.type === "rupa:words") words ||= since();
      if (message.type === "rupa:ready") {
        words ||= since();
        whole ||= since();
      }
      write();
    });
    const count = (now: number) => {
      const gap = now - last;
      last = now;
      if (gap > LATE) late++;
      longest = Math.max(longest, gap);
      if (trip?.theme.slug === slug) return void requestAnimationFrame(count);
      grown = since();
      write();
    };
    requestAnimationFrame(count);
    function write() {
      if (told || !whole || !grown) return;
      told = true;
      stop();
      // Once the theme's page stands, so that its own lines do not push these away.
      window.setTimeout(() => {
        trace(`in: words ${words} ms, whole ${whole} ms, grown ${grown} ms`, true);
        trace(`in: ${late} late frames while growing, longest ${Math.round(longest)} ms`, true);
      }, 500);
    }
  }

  /** Under reduced motion, and where nothing can fly: the page fades in once it is whole. */
  function fadeIn({ slug, source, title }: Entering) {
    carrier().load(slug, source, title);
    carrier().ahead();
    return new Promise<boolean>((route) => {
      const end = () => {
        waiting = null;
        stop();
        window.clearTimeout(patience);
      };
      const show = () => {
        end();
        carrier().tell({ type: "rupa:pause", paused: false });
        void carrier()
          .fade(1, FADE)
          .then(() => route(true));
      };
      const stop = carrier().listen((message) => message.type === "rupa:ready" && show());
      const patience = window.setTimeout(show, PATIENCE);
      waiting = () => {
        end();
        carrier().drop();
        route(false);
      };
    });
  }

  /** The route changes once the bar and the footer have left, not before. */
  const routed = () =>
    new Promise<boolean>((route) => {
      trip!.route = route;
      trip!.routing = window.setTimeout(() => route(true), DURATION.small * 1000);
    });

  /** Turns the flight under way back into its panel, from where it is. */
  function back() {
    if (waiting) return waiting();
    if (!trip || trip.clock.towards === -1) return;
    trip.clock.turn(-1, performance.now());
    window.clearTimeout(trip.routing);
    wanted = null;
    trip.route?.(false);
    trip.canvas = canvas()?.back(trip.clock) ?? Promise.resolve();
    follow(trip.clock);
    carrier().turn(arrived);
  }

  /** And on again, where it was turned back and is wanted after all. */
  function forth() {
    if (!trip || trip.clock.towards === 1) return;
    trip.clock.turn(1, performance.now());
    trip.canvas = canvas()?.enter(trip.theme.slug, trip.clock) ?? Promise.resolve();
    follow(trip.clock);
    if (!carrier().slug) load(trip.theme, 0);
    carrier().turn(arrived);
  }

  /**
   * Into a theme: out of its panel, of the canvas or of the flat page. Resolves with whether
   * the address is to change.
   */
  function enter(theme: Entering): Promise<boolean> {
    if (trip) {
      // One panel at a time: a press on another, while one is on its way, is not taken.
      if (trip.theme.slug !== theme.slug) return Promise.resolve(false);
      forth();
      return routed();
    }
    unwatch();
    if (theme.panel) left = window.scrollY;
    const room = theme.panel ? null : canvas();
    ground = theme.ground;
    if (carrier().slug && carrier().slug !== theme.slug) carrier().drop();
    const face: Face | null = calm() ? null : theme.panel ? faceOfPanel(theme.panel) : (room?.face(theme.slug) ?? null);
    if (!face) return fadeIn(theme);
    const clock = clockFrom(1);
    room?.setInto(theme.ground);
    trip = { theme, clock, face, canvas: room?.enter(theme.slug, clock) ?? Promise.resolve(), routing: 0, arrived: [] };
    if (theme.page) {
      turnGround(theme.ground, clock);
      flat = theme.page;
      trip.copy = copyOf(theme.page);
      face.under = trip.copy.querySelector(`a[data-slug="${CSS.escape(theme.slug)}"] .picture-box`);
    }
    carrier().fly(face, clock, theme.ground, arrived, trip.copy);
    time(theme.slug);
    load(theme, clock.lift);
    return routed();
  }

  /**
   * The way back from a theme's page, out of the frame as it stands: with the canvas at once,
   * into the flat page once it is there to say where its panel stands.
   */
  function out(panel?: HTMLElement | null, page?: HTMLElement | null) {
    const room = panel ? null : canvas();
    const slug = carrier().slug!;
    const face = calm() ? null : panel ? faceOfPanel(panel) : (room?.face(slug) ?? null);
    if (!face) {
      room?.rest();
      return false;
    }
    const clock = clockFrom(-1, true);
    if (ground) room?.setInto(ground);
    void room?.resurface(true);
    carrier().tell({ type: "rupa:pause", paused: true });
    trip = { theme: { slug, source: "", title: "", ground }, clock, face, canvas: room?.back(clock) ?? Promise.resolve(), routing: 0, arrived: [] };
    if (page) {
      turnGround(ground, clock);
      flat = page;
    }
    carrier().fly(face, clock, ground, arrived, page);
    setOut(clock);
    return true;
  }

  return {
    enter,
    back,
    landed,
    /** Whether the way back is under way. */
    get leaving() {
      return trip?.clock.towards === -1;
    },
    /** The theme on its way, whose frame may still be to ask for, or else the one whose frame
        is held. */
    get slug() {
      return trip?.theme.slug ?? held()?.slug ?? null;
    },
    /** Whether the frame of this theme is carried here: held, or on a way that is still to ask
        for it, which a slow device may do after the theme's page has come. */
    holds: (slug: string) => trip?.theme.slug === slug || held()?.slug === slug,
    /** The ground of the theme's page now, which the way back goes out of. */
    ground(colour: string) {
      ground = colour;
      canvas()?.setInto(colour);
    },
    /**
     * The gallery stands and can take back the theme: the canvas, ready, or the flat page with
     * the panel of the theme. Resolves once the way back has arrived; null where no theme is
     * held or on its way.
     */
    home(panel?: HTMLElement | null, page?: HTMLElement | null): Promise<void> | null {
      if (waiting) waiting();
      if (!trip && !held()?.slug) return null;
      if (panel) bringBack(panel);
      if (trip) {
        // A copy of the page as it was left is in flight: the page that has come stays under it.
        if (trip.copy && page) {
          page.style.visibility = "hidden";
          flat = page;
        }
        back();
        return landed();
      }
      if (out(panel, page)) return landed();
      return carrier()
        .fade(0, FADE)
        .then(() => carrier().drop());
    },
    /** Out at once, where the browser drew a transition of its own. */
    cut() {
      wanted = null;
      waiting?.();
      if (trip) window.clearTimeout(trip.routing);
      const done = trip;
      clear();
      trip = null;
      canvas()?.rest();
      held()?.drop();
      if (done) finish(done);
    },
    /** Loads the frame of the theme in front, unseen, before it is pressed (`?ahead`). */
    ahead({ slug, source, title }: Entering) {
      if (trip || waiting) return;
      if (held()?.slug === slug) return;
      unwatch();
      held()?.drop();
      carrier().load(slug, source, title);
      carrier().ahead();
      unwatch = carrier().listen((message) => {
        if (message.type !== "rupa:ready") return;
        unwatch();
        // It has drawn its one picture: it rests until it is pressed.
        carrier().tell({ type: "rupa:pause", paused: true });
      });
    },
    /** The frame loaded ahead is thrown away: another theme has come to the front. */
    forget() {
      if (trip || waiting) return;
      unwatch();
      held()?.drop();
    },
  };
}
