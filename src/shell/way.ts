// The way into a theme and out of it (docs/ARCHITECTURE.md, Flight): the camera goes to the
// panel, or the flat page moves towards it, one dark closes over the window, the theme is built
// behind it, and the dark lifts as the theme opens. Back, the same reversed. One way at a time,
// turned back from wherever it is. The gallery asks for the way in, a theme's page and the
// browser's own buttons for the way back.
import type { CanvasHandle } from "../canvas/types";
import { AWAY, NEARER, nearness } from "../motion/flight";
import { CURVE, DURATION } from "../motion/names";
import { trace, tracing } from "../meter";
import { PATIENCE, type Carrier } from "./carrier";
import { createVeil, type Veil } from "./veil";

export type Entering = {
  slug: string;
  /** The frame's address. */
  source: string;
  title: string;
  /** The dark of its look. */
  dark: string;
  /** The panel of the flat page, where the canvas does not stand, and the page itself. */
  panel?: HTMLElement | null;
  page?: HTMLElement | null;
};

// In ms (DESIGN.md, Motion and Into the theme).
const DIVE = DURATION.dive * 1000;
const LIGHT = DURATION.light * 1000;
/** The dark closes over the second half of the way to the panel. */
const DUSK = DIVE / 2;
/** A theme's page dims to it. */
const BACK = 400;
/** To the dark and from it, under reduced motion. */
const FADE = 120;
/** The dark is never so short that it blinks: before a theme, and before the gallery. */
const DARK_IN = 200;
const DARK_OUT = 150;
/** Turned while it walks towards a panel of the flat page: how long it takes to be back. */
const TURNED = 500;
/** A frame is late once it has taken half as long again as one of sixty a second. */
const LATE = 25;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const settle = `cubic-bezier(${CURVE.settle})`;
const travel = `cubic-bezier(${CURVE.travel})`;
const drawn = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
const until = (time: number) => new Promise<void>((done) => window.setTimeout(done, time - performance.now()));

/** The one way under way. */
type Going = {
  slug: string;
  /** On the way to the dark, in the dark, on the way back. */
  phase: "near" | "dark" | "back";
  theme?: Entering;
  /** Told whether the address is to change. */
  route?: (go: boolean) => void;
  /** The dark of the way back, on its way or there. */
  dusk?: Promise<boolean>;
  /** The way back, once set out: whether it arrived. */
  done?: Promise<boolean>;
};

export type Way = ReturnType<typeof createWay>;

export function createWay({ carrier, held, canvas }: { carrier: () => Carrier; held: () => Carrier | null; canvas: () => CanvasHandle | null }) {
  let going: Going | null = null;
  let veil: Veil | null = null;
  const theVeil = () => (veil ??= createVeil());
  /** The dark of the theme's page now, which the way back goes into. */
  let dark = "";
  /** The flat page on its way to a panel or back, and how far down it was left. */
  let walking: Animation | null = null;
  let left: number | null = null;
  /** Who waits for the way to have ended. */
  const waiting: (() => void)[] = [];
  const arrive = () => waiting.splice(0).forEach((tell) => tell());

  /** The flat page towards a panel, or back from it: one transform of its middle. */
  function walk(page: HTMLElement, panel: HTMLElement, towards: boolean) {
    const main = page.querySelector<HTMLElement>("main")!;
    walking?.cancel();
    const at = main.getBoundingClientRect();
    const box = (panel.querySelector(".picture-box") ?? panel).getBoundingClientRect();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const near = nearness(box, { width: window.innerWidth, height: window.innerHeight });
    main.style.transformOrigin = `${x - at.x}px ${y - at.y}px`;
    const path = [{ transform: "none" }, { transform: `translate(${window.innerWidth / 2 - x}px, ${window.innerHeight / 2 - y}px) scale(${near})` }];
    walking = main.animate(towards ? path : path.reverse(), { duration: towards ? NEARER : AWAY, easing: towards ? travel : settle, fill: towards ? "forwards" : "backwards" });
    return walking.finished.catch(() => {});
  }

  /** And back from wherever it has come to. */
  function walkBack() {
    const main = (walking?.effect as KeyframeEffect | null)?.target as HTMLElement | null | undefined;
    if (!main) return Promise.resolve();
    const from = getComputedStyle(main).transform;
    walking!.cancel();
    walking = main.animate([{ transform: from }, { transform: "none" }], { duration: TURNED, easing: settle });
    return walking.finished.catch(() => {});
  }

  /** The flat page back where it was left, before its panel is looked for: the browser scrolls
      it there only after. Never left from here, the panel is brought into the window. */
  function bringBack(panel: HTMLElement) {
    if (left !== null) window.scrollTo({ top: left, behavior: "instant" });
    const { top, bottom } = panel.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) panel.scrollIntoView({ block: "center", behavior: "instant" });
  }

  /** The theme whose page stands, and who waits for one to. */
  let standing: string | undefined;
  let came: (() => void) | undefined;

  /** Resolves once the theme's page stands and its frame has drawn its page whole, or once
      they have had their patience. */
  const whole = (slug: string) =>
    new Promise<void>((done) => {
      let drawnWhole = false;
      const end = () => {
        stop();
        came = undefined;
        window.clearTimeout(patience);
        done();
      };
      const look = () => drawnWhole && standing === slug && end();
      const stop = carrier().listen((message) => {
        if (message.type !== "rupa:ready") return;
        drawnWhole = true;
        look();
      });
      came = look;
      const patience = window.setTimeout(end, PATIENCE);
    });

  /** What the owner reads from a device of their own (`?trace`, on a staging address): each
      time counted from the press. */
  function timing() {
    if (!tracing(window.location.hostname, window.location.search)) return null;
    const from = performance.now();
    const since = () => Math.round(performance.now() - from);
    let [dusk, ready, late, longest, last] = [0, 0, 0, 0, from];
    const count = (now: number) => {
      if (dusk) return;
      const gap = now - last;
      last = now;
      if (gap > LATE) late++;
      longest = Math.max(longest, gap);
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    return {
      dark: () => void (dusk = since()),
      ready: () => void (ready = since()),
      light() {
        const light = since();
        // Once the theme's page stands, so that its own lines do not push this away.
        window.setTimeout(() => trace(`in: dark ${dusk} ms, ready ${ready} ms, light ${light} ms, ${late} late frames before the dark, longest ${Math.round(longest)} ms`, true), 500);
      },
    };
  }

  /** The way in, step by step: each is taken only where nothing has turned it meanwhile. */
  async function into(me: Going, theme: Entering) {
    const mine = () => going === me;
    const still = calm();
    const clock = timing();
    if (carrier().slug !== theme.slug) carrier().drop();
    if (!still) {
      if (theme.panel) void walk(theme.page!, theme.panel, true);
      else void canvas()?.enter(theme.slug);
    }
    dark = theme.dark;
    theVeil().colour(dark);
    if (!(await theVeil().close(still ? FADE : DUSK, still ? 0 : DUSK)) || !mine()) return;
    clock?.dark();
    me.phase = "dark";
    const dusk = performance.now();
    canvas()?.sleep();
    // Its document is fetched since the press, and only now run: hydrating a theme's page
    // holds the thread for seconds on a slow device, which the camera must not feel.
    carrier().load(theme.slug, theme.source, theme.title);
    carrier().under(dark);
    me.route?.(true);
    theVeil().wait(theme.title, true);
    await whole(theme.slug);
    if (!mine()) return;
    clock?.ready();
    await theVeil().seen();
    await until(dusk + DARK_IN);
    if (!mine()) return;
    carrier().tell({ type: "rupa:pause", paused: false });
    carrier().stand();
    // The frame has heard that it is seen before the first of the light.
    await drawn();
    if (!mine()) return;
    going = null;
    // The keys are the theme's, unless the visitor has put the focus somewhere.
    if (!document.activeElement || document.activeElement === document.body) carrier().frame?.focus({ preventScroll: true });
    clock?.light();
    arrive();
    void theVeil().open(still ? FADE : LIGHT);
  }

  /** Turned back before it was dark: from where it is, and no address has changed. */
  function turnBack(me: Going) {
    me.route?.(false);
    const back: Going = (going = { slug: me.slug, phase: "back" });
    carrier().drop();
    const camera = me.theme?.panel ? walkBack() : canvas()?.back();
    return (back.done = Promise.all([camera, theVeil().open(calm() ? FADE : LIGHT)]).then(() => {
      if (going !== back) return false;
      going = null;
      arrive();
      return true;
    }));
  }

  /** The way back, once the gallery stands: into the dark, the frame thrown away, the gallery
      drawn, and out of the dark with the camera already drawing back. */
  async function out(me: Going, panel?: HTMLElement | null, page?: HTMLElement | null) {
    const mine = () => going === me;
    const still = calm();
    theVeil().colour(dark);
    if (!(await (me.dusk ??= theVeil().close(still ? FADE : BACK))) || !mine()) return false;
    theVeil().wait(carrier().title, false);
    const dusk = performance.now();
    carrier().drop();
    walking?.cancel();
    const room = panel ? null : canvas();
    if (panel) bringBack(panel);
    // At its panel again, and drawn there, whether it was gone into or never was.
    if (room && still) room.rest();
    else if (room) {
      void room.enter(me.slug);
      room.sleep();
    }
    room?.wake();
    await drawn();
    await drawn();
    await until(dusk + DARK_OUT);
    await theVeil().seen();
    if (!mine()) return false;
    const lifted = theVeil().open(still ? FADE : LIGHT);
    const camera = still ? undefined : panel ? walk(page!, panel, false) : room?.back();
    await Promise.all([camera, lifted]);
    if (!mine()) return false;
    going = null;
    arrive();
    return true;
  }

  return {
    /**
     * Into a theme: out of its panel, of the canvas or of the flat page. Resolves with whether
     * the address is to change, which it is once it is dark.
     */
    enter(theme: Entering): Promise<boolean> {
      // One at a time: a press on another, while one is on its way or back, is not taken.
      if (going && (going.phase !== "back" || going.slug !== theme.slug)) return Promise.resolve(false);
      if (theme.panel) left = window.scrollY;
      const me: Going = (going = { slug: theme.slug, phase: "near", theme });
      const routed = new Promise<boolean>((route) => (me.route = route));
      void into(me, theme);
      return routed;
    },

    /** From a theme's page, or from the dark on the way to it: the page rests and dims.
        Resolves once it is dark, and the address may go back. */
    back(): Promise<unknown> {
      // Not yet dark, as when the theme's page stands already, gone forward to: from where the
      // camera is.
      if (going?.phase === "near") {
        void turnBack(going);
        return Promise.resolve();
      }
      if (going?.phase === "back") return going.dusk ?? Promise.resolve();
      const slug = going?.slug ?? held()?.slug;
      if (!slug) return Promise.resolve();
      if (!going) carrier().tell({ type: "rupa:pause", paused: true });
      going = { slug, phase: "back" };
      theVeil().colour(dark);
      theVeil().hush();
      return (going.dusk = theVeil().close(calm() ? FADE : BACK));
    },

    /**
     * The gallery stands and can take back the theme: the canvas, ready, or the flat page with
     * the panel of the theme. Resolves with whether the way back arrived; null where no theme
     * is held or on its way.
     */
    home(panel?: HTMLElement | null, page?: HTMLElement | null): Promise<boolean> | null {
      if (going?.phase === "near") return turnBack(going);
      const slug = going?.slug ?? held()?.slug;
      if (!slug) return null;
      if (going?.phase !== "back") going = { slug, phase: "back" };
      return (going.done ??= out(going, panel, page));
    },

    /** Out at once, where the browser drew a transition of its own. */
    cut() {
      going?.route?.(false);
      going = null;
      walking?.cancel();
      veil?.cut();
      held()?.drop();
      canvas()?.rest();
      arrive();
    },

    /** Resolves once the way in under way, if any, has come to the light. */
    landed: () => (going && going.phase !== "back" ? new Promise<void>((done) => waiting.push(done)) : Promise.resolve()),
    /** Whether the way back is under way. */
    get leaving() {
      return going?.phase === "back";
    },
    /** The theme on its way, or else the one whose frame is held. */
    get slug() {
      return going?.slug ?? held()?.slug ?? null;
    },
    /** Whether the frame of this theme is carried here: held, or on a way that is still to ask
        for it. */
    holds: (slug: string) => held()?.slug === slug || (going?.phase !== "back" && going?.slug === slug),
    /** A theme's page stands. What it gives back says that it has gone. */
    visit(slug: string) {
      standing = slug;
      came?.();
      return () => {
        if (standing === slug) standing = undefined;
      };
    },
    /** The dark of the theme's page now. */
    dark(colour: string) {
      dark = colour;
    },
  };
}
