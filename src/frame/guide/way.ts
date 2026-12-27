// The frame's own way to a room (docs/ARCHITECTURE.md, The way to a room). The page is not
// scrolled through the rooms between. What is out of sight is skipped, at an estimated height
// until it is drawn, and everything after it moves when that turns true: so the true heights are
// learnt beforehand (heights.ts), and the page goes to its place by one scroll, with nothing left
// to move it. On a laptop a view transition holds the old picture and the new place melts in over
// it (guide.css). On a tablet and a phone, in every browser, the old fades out, the page goes, and
// the new fades in where it stood; the contents stay. The landing waits for no browser: a way that
// has not ended in time is landed without it.
import { trace } from "../../meter";
import { FEW, learn } from "./heights";

/** A tablet or a phone: a narrow window, or a finger as the main pointer. */
const HANDHELD = "(max-width: 1023px), (pointer: coarse)";
/** The fade of a tablet and a phone, in milliseconds: out, and then in. */
const OUT = 160, IN = 200;
/** As long as a way is given to end by itself, before it is landed without its browser. */
const WAITS = 2000;
/** As long after its end the place is looked at once more, for what could not be learnt. */
const AGAIN = 300;
/** What tells that the visitor has taken the page. */
const TAKES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** Only the latest way takes its marks away again. */
let latest = 0;
/** Ends the way under way, where there is one. */
let quit: (() => void) | undefined;
/** What the fade of a way holds, over all of the page but the contents. */
let fades: Animation[] = [];

const frame = () => new Promise<number>(requestAnimationFrame);

/** All of the page but the contents, piece by piece: in the guide its rooms and its head, and
    around it what stands beside it at every depth. */
function pieces(): HTMLElement[] {
  const guide = document.getElementById("guide")!;
  const all = [...guide.querySelectorAll<HTMLElement>(":scope > :not(.guide-contents, .guide-body), :scope > .guide-body > * > *")];
  for (let one: HTMLElement = guide; one !== document.body; one = one.parentElement!)
    all.push(...([...one.parentElement!.children] as HTMLElement[]).filter((other) => other !== one && !/^(SCRIPT|STYLE)$/.test(other.tagName)));
  return all;
}

/** How much of the page is shown, as the fades stand. */
const shown = () => (fades.length ? Number(getComputedStyle((fades[0].effect as KeyframeEffect).target!).opacity) : 1);
const unfade = () => {
  for (const one of fades) one.cancel();
  fades = [];
};
/** Fades all of the page but the contents from one strength to another, and holds it there. */
function fade(from: number, to: number, duration: number) {
  unfade();
  fades = pieces().map((piece) => piece.animate({ opacity: [from, to] }, { duration, easing: to ? "ease-out" : "ease-in", fill: "forwards" }));
  return Promise.all(fades.map((one) => one.finished));
}

/** Takes the page to `target`, until the visitor takes it back; at once where asked to. */
export function go(target: Element, arrived?: () => void, atOnce = false): () => void {
  const root = document.documentElement;
  const was = shown();
  quit?.();
  const mine = ++latest;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  /** How far the page still has to go, as things stand now. */
  const left = () => Math.min(target.getBoundingClientRect().top - margin, root.scrollHeight - innerHeight - scrollY);
  /** The one scroll there is, to a place and not by a distance: Safari on iOS takes a distance
      twice over in a frame, at once and again when its other process hears of it, which swung the
      page between two places (tests/ios, 27 December). */
  const move = () => {
    const off = left();
    // Within half a pixel there is nothing to mend: more would show a row of a place's divider.
    if (Math.abs(off) > 0.5) scrollTo({ top: scrollY + off, behavior: "instant" });
  };
  /** For `?trace`: how far the page is, and how far it still has to go. */
  const tell = (word: string) => trace(`${word} ${target.id}: at ${Math.round(scrollY)}, ${Math.round(left())} to go`);

  const calm = atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fading = !calm && matchMedia(HANDHELD).matches;
  const melting = !calm && !fading && !!document.startViewTransition && Math.abs(left()) >= 1;
  tell(fading ? "fade to" : melting ? "melt to" : "at once to");
  setTimeout(tell, 1500, "later");

  const listening = new AbortController();
  let over = false, late = 0, again = 0;
  /** Lets what was drawn to be learnt be skipped again. */
  let rest: (() => void) | undefined;
  /** Learns what it takes to know the place, and says whether there was anything to learn: heights
      change by it, above the window too. */
  const study = (most?: number) => {
    const drawn = learn(target, most), before = rest;
    if (drawn) rest = () => (before?.(), drawn());
    return !!drawn;
  };
  const nav = document.querySelector<HTMLElement>(".guide-contents");
  nav?.style.removeProperty("view-transition-name");

  /** Takes its marks away, and says that the page is there. */
  const done = () => {
    if (over) return;
    over = true;
    clearTimeout(late);
    if (mine !== latest) return; // a later way is under way, and the marks are its own
    delete root.dataset.going;
    nav?.style.removeProperty("view-transition-name");
    unfade();
    const drawn = rest;
    if (drawn) void frame().then(frame).then(drawn);
    tell("landed");
    arrived?.();
  };
  /** One look more, a little later: something that could not be learnt may have grown above. */
  const look = () => {
    again = window.setTimeout(() => {
      if (mine === latest) move();
      listening.abort();
    }, AGAIN);
  };
  /** Ends it for good, where the page stands. */
  const end = () => {
    clearTimeout(again);
    listening.abort();
    done();
  };
  const stop = () => void (mine === latest && quit?.());
  /** Hears the visitor take the page; a press on a link into the guide starts a way of its own. */
  const hear = (take: () => void) => {
    for (const type of TAKES)
      addEventListener(type, (event) => (event.target as Element).closest?.('a[href^="#guide"]') || take(), { capture: true, passive: true, signal: listening.signal });
  };

  if (!melting) {
    let there = false;
    /** At the place, whatever is still to be done: nothing is waited for. */
    const land = () => {
      if (!there) {
        there = true;
        study();
        move();
      }
      done();
    };
    quit = end;
    if (!fading || Math.abs(left()) < 1) {
      // Heights that change and a scroll in one go make layers flash blank on iOS (WebKit 310087):
      // on a tablet and a phone, where there was something to learn, the page goes two frames later.
      const pass = async () => {
        if (study() && matchMedia(HANDHELD).matches) await frame().then(frame);
        if (over || mine !== latest) return;
        there = true;
        move();
        done();
        look();
      };
      hear(() => {
        land();
        end();
      });
      late = window.setTimeout(land, WAITS);
      void pass();
      return stop;
    }
    root.dataset.going = "";
    const pass = async () => {
      await fade(was, 0, OUT);
      if (over || mine !== latest) return;
      // A few at a time behind the faded page: all at once is half a second in which a slow phone
      // hears nothing.
      let drawn = false;
      for (; study(FEW); drawn = true) {
        await frame();
        if (over || mine !== latest) return;
      }
      if (drawn) await frame();
      if (over || mine !== latest) return;
      there = true;
      move();
      // Shown again once the place has stood still for two frames.
      for (let still = 0, last = NaN; still < 2; ) {
        await frame();
        if (over || mine !== latest) return;
        move();
        const top = target.getBoundingClientRect().top;
        still = top === last ? still + 1 : 0;
        last = top;
      }
      await fade(0, 1, IN);
      done();
      look();
    };
    hear(() => {
      land();
      end();
    });
    late = window.setTimeout(land, WAITS);
    // A fade that is cancelled was cancelled by what has taken the way over.
    pass().catch(() => {});
    return stop;
  }

  // The contents stay where they are while the page goes by under them, where they are in sight.
  if (nav && nav.getBoundingClientRect().bottom > 0 && nav.getBoundingClientRect().top < innerHeight) nav.style.viewTransitionName = "guide-contents";
  root.dataset.going = "";
  let skipped = false;
  // A browser that calls back only once the way has been given up has nothing left to move.
  const way = document.startViewTransition(() => {
    if (over) return;
    study();
    move();
  });
  way.ready.catch(() => {});
  /** What grew above the place while it melted in has pushed it on: taken up, unless the visitor
      has taken the page. */
  const finish = () => {
    if (!skipped && mine === latest) move();
    listening.abort();
    done();
  };
  void way.finished.finally(finish);
  /** Ends the way where it goes: what is under it is in its place already, and the visitor's
      own movement is not taken back. */
  const skip = () => {
    skipped = true;
    way.skipTransition();
  };
  quit = () => {
    skip();
    end();
  };
  // No callback, or no end: the page is taken there without them.
  late = window.setTimeout(() => {
    tell("given up on the way to");
    skip();
    if (mine === latest) {
      study();
      move();
    }
    listening.abort();
    done();
  }, WAITS);
  // While it runs, a press lands on the page as a whole. A finger's tap finds its control
  // once the way has ended; a mouse's click does not, and is handed on to it.
  addEventListener(
    "pointerdown",
    (press) => {
      if (press.pointerType !== "mouse") return;
      const hand = (click: MouseEvent) => {
        if (click.target !== root) return;
        document.elementFromPoint(click.clientX, click.clientY)?.closest<HTMLElement>("a, button, input, label, summary")?.click();
      };
      addEventListener("click", hand, { capture: true, once: true });
    },
    { capture: true, signal: listening.signal },
  );
  // A press, a wheel, or a touch in the middle of it is obeyed at once.
  for (const type of TAKES) addEventListener(type, () => skip(), { capture: true, passive: true, signal: listening.signal });
  return stop;
}
