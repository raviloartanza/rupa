"use client";

// The gallery (PRD, FR-01 to FR-11): the home page a visitor explores. The server sends the
// flat page; where the device can draw it, the canvas takes over in the room behind the page
// (shell/room.tsx). This page holds what the visitor asked for, and tells the canvas.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent } from "react";
import { canvasRefusal, type Refusal } from "../../canvas/support";
import type { Direction } from "../../canvas/types";
import { measuring, onStaging, tracing } from "../../meter";
import { growDialog } from "../../motion/morph";
import { Presence } from "../give";
import { useRoom, type Listener, type Options } from "../room";
import { frameAddress, markInside } from "../theme-page/handoff";
import { groundKey, lookKey, readGround } from "../theme-page/look";
import { useMedia } from "../theme-page/use-media";
import { useClient } from "../use-client";
import { lightAtOnce, useLight } from "../use-mode";
import { SEEN_KEY } from "./coming";
import { createBreath, type Breath } from "./breath";
import { byKeys } from "./by-keys";
import type { Entry } from "./entries";
import { Footer } from "./footer";
import { countsOf, firstOf, isOn, LABELS, matching, NOTHING, readQuery, toggle, writeQuery, type Group, type Query } from "./find";
import { Grid } from "./grid";
import { HowItWorks } from "./how-it-works";
import { LEFT_KEY, readLeft, writeLeft } from "./left";
import { Navbar } from "./navbar";
import "./gallery.css";

/** What stands for "not read yet": the server knows neither address, device, nor storage. */
const SERVER = "server";
/** A tablet and a phone, where the open navbar is a sheet. */
const SHEET = "(max-width: 1023px)";
/** As long as a theme's frame waits for the canvas to be built to go into. */
const BUILT_WAITS = 5000;
const DIRECTIONS: Partial<Record<string, Direction>> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
/** A search is written to the address once the typing stops. */
const QUIET = 200;

const kept = (storage: () => Storage, key: string) => {
  try {
    return storage().getItem(key);
  } catch {
    return null; // a browser that refuses storage still works; it just forgets
  }
};
const keep = (storage: () => Storage, key: string, value: string) => {
  try {
    storage().setItem(key, value);
  } catch {
    // As above.
  }
};

type Facts = [search: string, refusal: Refusal | null, seen: boolean, mine: string[]];

/** What only the browser knows, as one string, so that it can be read as a store. */
const facts = (entries: readonly Entry[]) =>
  JSON.stringify([
    window.location.search,
    canvasRefusal(),
    kept(() => localStorage, SEEN_KEY) !== null,
    entries.filter((entry) => kept(() => localStorage, lookKey(entry.slug)) !== null).map((entry) => entry.slug),
  ] satisfies Facts);

/** How this page was come to: a fresh visit opens on the first theme. */
const returned = () => ["back_forward", "reload"].includes((performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type ?? "");

const lineFor = (count: number) =>
  count === 0
    ? "The first themes are on their way."
    : count === 1
      ? "1 living theme. Open it, make it yours, copy the prompt."
      : `${count} living themes. Open one, make it yours, copy the prompt.`;

export function Gallery({ entries }: { entries: Entry[] }) {
  const room = useRoom()!;
  const { visited } = room;
  const router = useRouter();
  const read = useClient<string>(() => facts(entries), SERVER);
  const client = useMemo(() => (read === SERVER ? undefined : (JSON.parse(read) as Facts)), [read]);

  // The address and the first visit are read once: from then on the page holds them.
  const [start, setStart] = useState<{ query: Query; first: boolean }>();
  const [query, setQuery] = useState<Query>(NOTHING);
  if (!start && client) {
    const found = readQuery(new URLSearchParams(client[0]));
    setStart({ query: found, first: !client[2] && !isOn(found) && !visited() });
    setQuery(found);
  }

  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const sheet = useMedia(SHEET);
  const light = useLight();

  const [moved, setMoved] = useState(false);
  // Back from a theme, the bar comes once the room is in sight again.
  const [flying, setFlying] = useState(() => !!visited() && (!!room.canvas || !!room.way.slug));
  const [front, setFront] = useState<string | null>(null);
  const [rested, setRested] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const [said, setSaid] = useState("");

  // The canvas wherever the device can draw it, and the flat page where it cannot.
  const wants = !!client && client[1] === null && entries.length > 0 && !room.failed;
  const paused = room.paused ?? (reduced || client?.[1] === "saves-data");
  const view = !start ? "served" : wants ? (room.canvas && room.ready ? "canvas" : "coming") : "grid";

  const found = useMemo(() => matching(entries, query), [entries, query]);
  const foundSlugs = useMemo(() => new Set(found.map((entry) => entry.slug)), [found]);
  const counts = useMemo(() => countsOf(entries, query), [entries, query]);
  const filtering = isOn(query);
  const gathering = filtering ? JSON.stringify(found.map((entry) => entry.slug)) : "null";
  const marked = client?.[3].join(" ") ?? "";
  const mine = useMemo(() => new Set(marked.split(" ").filter(Boolean)), [marked]);
  const first = !!start?.first && !moved;
  /** The sentence of a first visit has just been moved past, and is still dissolving. */
  const [dissolved, setDissolved] = useState(false);
  const dissolving = !!start?.first && moved && !dissolved;

  const list = useRef<HTMLUListElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const how = useRef<HTMLDialogElement>(null);
  const breath = useRef<Breath>(undefined);
  const writing = useRef<{ timer: number; write: () => void }>(undefined);
  /** The arrow keys moved the room last: the focus goes with what comes to the front. */
  const stepping = useRef(false);
  /** Whether a menu of the bar was open when the last press began: what that press closes. */
  const pressedOnMenu = useRef(false);
  /** The focus is being moved to where the room already is. */
  const following = useRef(false);
  /** There is no way back to make from here: it has been made, or a way in has set out, which
      a canvas that is built in the middle of it is not to turn. */
  const flown = useRef(false);

  useEffect(() => {
    // Asked of the window itself: `sheet` still says what the server said.
    const made = createBreath(setOpen, window.matchMedia(SHEET).matches);
    breath.current = made;
    // Back from a theme the visitor knows what the bar holds, and the room is the thing.
    if (visited()) made.drag();
    return () => made.dispose();
  }, [visited]);

  const linkOf = (slug: string) => list.current?.querySelector<HTMLAnchorElement>(`a[data-slug="${CSS.escape(slug)}"]`);
  const follow = (slug: string) => {
    following.current = true;
    // TypeScript does not know `focusVisible`, and not every browser heeds it.
    linkOf(slug)?.focus({ preventScroll: true, focusVisible: byKeys() } as FocusOptions);
    following.current = false;
  };

  // --- The address.
  const flush = () => {
    const waiting = writing.current;
    if (!waiting) return;
    window.clearTimeout(waiting.timer);
    writing.current = undefined;
    waiting.write();
  };
  const ask = (next: Query, later = false) => {
    setQuery(next);
    setMoved(true);
    if (writing.current) window.clearTimeout(writing.current.timer);
    const write = () => window.history.replaceState(null, "", `${window.location.pathname}${writeQuery(next)}`);
    writing.current = { write, timer: window.setTimeout(flush, later ? QUIET : 0) };
  };
  // A write that waits must not land on the page that comes after this one.
  useEffect(() => () => window.clearTimeout(writing.current?.timer), []);
  const clear = () => ask(NOTHING);

  // --- Into a theme.
  const leave = () => {
    flush();
    if (room.canvas) keep(() => sessionStorage, LEFT_KEY, writeLeft({ place: room.canvas.getPlace(), query: writeQuery(query) }));
  };
  /** The frame of a theme as it is come to from here, and the ground of its look. */
  const frameOf = useCallback(
    (slug: string) => {
      const entry = entries.find((one) => one.slug === slug)!;
      const look = kept(() => localStorage, lookKey(slug));
      return {
        slug,
        title: entry.name,
        source: frameAddress(slug, look, { settled: true, trace: tracing(window.location.hostname, window.location.search) }),
        ground: readGround(kept(() => localStorage, groundKey(slug))) ?? entry.ground,
      };
    },
    [entries],
  );
  /** A theme's page and its frame, fetched before they are asked for. */
  const fetchAhead = useCallback(
    (slug: string) => {
      router.prefetch(`/themes/${slug}`);
      const address = frameOf(slug).source;
      if (document.head.querySelector(`link[href="${address}"]`)) return;
      document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: address }));
    },
    [router, frameOf],
  );
  const page = useRef<HTMLDivElement>(null);
  /** The theme being flown into, until its page comes. `asked`: the router has been told. */
  const going = useRef<{ slug: string; asked?: boolean }>(undefined);
  /** Into a theme: out of its panel on the canvas, or out of `panel` of the flat page. */
  const enter = (slug: string, panel?: HTMLElement | null) => {
    if ((!panel && !room.canvas) || going.current) return;
    fetchAhead(slug);
    flown.current = true;
    setFlying(true);
    breath.current?.drag();
    const mine: { slug: string; asked?: boolean } = (going.current = { slug });
    // The theme's page comes under the carrier while it grows. The bar and the footer have left
    // by then.
    void room.way.enter({ ...frameOf(slug), panel, page: panel && page.current }).then((go) => {
      if (going.current !== mine) return;
      if (!go) return void (going.current = undefined);
      leave();
      markInside();
      mine.asked = true;
      router.push(`/themes/${slug}`, { scroll: false });
    });
  };
  /** Turned back before the theme's page came: the flight turns where it is or, landed already,
      as on a slow line, is flown from the start. A page already asked for is not taken, and
      nothing of the way in is left to hold the next press. */
  const stay = () => {
    const turned = going.current;
    if (!turned) return;
    going.current = undefined;
    // Asking for where we are takes the router off the page it was asked for.
    if (turned.asked) router.replace(`${window.location.pathname}${window.location.search}`, { scroll: false });
    const panel = view === "canvas" ? null : linkOf(turned.slug);
    void (room.way.home(panel, panel && page.current) ?? Promise.resolve()).then(() => going.current || setFlying(false));
  };
  const openLink = (entry: Entry, event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    if (view === "canvas") return enter(entry.slug);
    flush();
    // From the flat page the theme grows out of its panel as well.
    enter(entry.slug, event.currentTarget);
  };
  // The browser's own ways. Back, before the theme's page came: it leads to no other page.
  // Forward, to a theme's page: it grows out of its panel as at a press, unless the browser has
  // drawn a transition of its own.
  const popped = useRef<(event: PopStateEvent) => void>(undefined);
  useEffect(() => {
    popped.current = (event) => {
      if (going.current) return stay();
      const slug = /^\/themes\/([a-z0-9-]+)\/?$/.exec(window.location.pathname)?.[1];
      if (!slug || event.hasUAVisualTransition || !entries.some((entry) => entry.slug === slug)) return;
      const panel = view === "canvas" ? null : linkOf(slug);
      if (view === "canvas" ? !room.canvas : !panel) return;
      markInside();
      flown.current = true;
      setFlying(true);
      breath.current?.drag();
      void room.way.enter({ ...frameOf(slug), panel, page: panel && page.current });
    };
  });
  const { onStep } = room;
  useLayoutEffect(() => onStep((event) => popped.current?.(event)), [onStep]);

  // --- What the canvas says.
  const hear = useRef<Listener>({});
  useEffect(() => {
    hear.current = {
      onFront(slug) {
        setFront(slug);
        const at = document.activeElement;
        if (slug && stepping.current && (at === document.body || list.current?.contains(at))) follow(slug);
      },
      onPress(slug) {
        // On a tablet and a phone a press beside an open menu or sheet closes it, and does
        // no more.
        if (sheet && pressedOnMenu.current) return;
        if (sheet && open) breath.current?.close();
        else enter(slug);
      },
      onMove() {
        setMoved(true);
        breath.current?.move();
      },
      onDrag() {
        stepping.current = false;
        // A hand takes the room elsewhere: no theme is left with a focus that is not in front.
        const at = document.activeElement;
        if (at instanceof HTMLElement && list.current?.contains(at)) at.blur();
        setMoved(true);
        // A drag that closes a menu of the sheet leaves the sheet open under it.
        if (!(sheet && pressedOnMenu.current)) breath.current?.drag();
      },
      onLeft() {
        setFlying(false);
        const slug = visited();
        if (slug && slug === room.canvas?.front()) follow(slug);
      },
    };
  });
  const { listen } = room;
  useEffect(
    () =>
      listen({
        onFront: (slug) => hear.current.onFront?.(slug),
        onPress: (slug) => hear.current.onPress?.(slug),
        onMove: () => hear.current.onMove?.(),
        onDrag: () => hear.current.onDrag?.(),
        onLeft: () => hear.current.onLeft?.(),
      }),
    [listen],
  );

  // On a staging address, `?measure` measures the canvas; nothing else loads that code.
  useEffect(() => {
    if (!measuring(window.location.hostname, window.location.search)) return;
    const away = new AbortController();
    void import("../../measure/gallery").then(({ measureGallery }) => measureGallery(away.signal));
    return () => away.abort();
  }, []);

  // --- The canvas: built once the page has loaded, then told of every change.
  const options = useRef<() => Options>(undefined);
  useEffect(() => {
    options.current = () => {
      const seen = visited();
      const left = seen || returned() ? readLeft(kept(() => sessionStorage, LEFT_KEY)) : null;
      return {
        panels: entries.map((entry) => ({
          slug: entry.slug,
          name: entry.name,
          kinds: entry.kinds.map((kind) => LABELS.kind[kind]),
          accent: entry.accent,
          changed: mine.has(entry.slug),
          desktop: entry.desktop,
          mobile: entry.mobile,
        })),
        mode: light,
        paused,
        reducedMotion: reduced,
        place: left?.place ?? null,
        into: seen ? (readGround(kept(() => localStorage, groundKey(seen))) ?? entries.find((entry) => entry.slug === seen)?.ground) : undefined,
        matches: JSON.parse(gathering) as string[] | null,
        entered: seen ?? null,
        opening:
          first &&
          (() => {
            // The panels behind the sentence are held dim, so that its words are read. Where
            // it rests, which under an open sheet is not where it stands for now.
            const lines = [...opening.current!.children] as HTMLElement[];
            const x = Math.min(...lines.map((line) => line.offsetLeft));
            const y = Math.min(...lines.map((line) => line.offsetTop));
            return new DOMRect(x, y, Math.max(...lines.map((line) => line.offsetLeft + line.offsetWidth)) - x, Math.max(...lines.map((line) => line.offsetTop + line.offsetHeight)) - y);
          }),
        governor: window.__rupaGovernor !== false,
      };
    };
  });
  useEffect(() => {
    if (!wants || room.canvas) return;
    const build = () => room.build(options.current!());
    if (document.readyState === "complete") build();
    else {
      window.addEventListener("load", build, { once: true });
      return () => window.removeEventListener("load", build);
    }
  }, [wants, room]);

  useEffect(() => {
    if (view === "served") return;
    delete document.documentElement.dataset.canvas;
    if (view === "canvas") room.show(true);
    else if (view === "coming") room.show(false);
    else if (view === "grid") {
      room.show(false);
      room.canvas?.sleep();
    }
  }, [view, room]);

  // Back from a theme's page, its frame goes into the panel it came from, where that was left.
  useEffect(() => {
    if (view === "canvas" && room.canvas) {
      keep(() => localStorage, SEEN_KEY, "1");
      // Built only after the frame had given up waiting for it, it rests in the gallery.
      if (flown.current) return room.canvas.inspect().inside ? room.canvas.rest() : undefined;
      flown.current = true;
      const back = room.way.home();
      if (!back) room.canvas.wake();
      void (back ?? Promise.resolve()).then(() => hear.current.onLeft?.());
    } else if (view === "grid" && !flown.current) {
      flown.current = true;
      const slug = room.way.slug;
      const back = slug ? room.way.home(linkOf(slug), page.current) : null;
      void (back ?? Promise.resolve()).then(() => setFlying(false));
    }
  }, [view, room]);
  // Come to from a theme's address the canvas has yet to be built: should that take long, the
  // frame gives way at once.
  useEffect(() => {
    const late = window.setTimeout(() => {
      if (flown.current || !room.way.slug) return;
      flown.current = true;
      void room.way.home()?.then(() => setFlying(false));
    }, BUILT_WAITS);
    return () => window.clearTimeout(late);
  }, [room]);

  // On a staging address, `?ahead` loads the frame of the theme in front before it is pressed,
  // once the canvas has stood still for a second; another theme in front throws it away.
  useEffect(() => {
    if (view !== "canvas" || !front || !onStaging(window.location.hostname) || !new URLSearchParams(window.location.search).has("ahead")) return;
    let still = 0;
    const look = window.setInterval(() => {
      still = room.canvas?.inspect().moving || going.current ? 0 : still + 1;
      if (still === 4) room.way.ahead(frameOf(front));
    }, 250);
    return () => {
      window.clearInterval(look);
      if (!going.current) room.way.forget();
    };
  }, [view, front, room, frameOf]);

  useEffect(() => room.gather(gathering), [gathering, room]);
  useEffect(() => room.canvas?.setMode(light, lightAtOnce()), [light, room.canvas]);
  useEffect(() => room.canvas?.setPaused(paused), [paused, room.canvas]);
  useEffect(() => room.canvas?.setReducedMotion(reduced), [reduced, room.canvas]);
  useEffect(() => room.canvas?.setChanged([...mine]), [mine, room.canvas]);

  // --- The navbar's actions.
  const show = (entry: Entry) => {
    setPicked(entry.slug);
    setRested(entry.slug);
    const link = linkOf(entry.slug);
    link?.focus({ preventScroll: true });
    link?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  };
  const submit = () => {
    const target = firstOf(found, query.q);
    if (!target) return;
    flush();
    if (sheet) {
      search.current?.blur();
      breath.current?.close();
    }
    if (view === "canvas") void room.canvas?.flyTo(target.slug);
    else show(target);
  };
  const pick = () => {
    stepping.current = false;
    setMoved(true);
    // Out of the way of what is picked.
    breath.current?.drag();
    if (view === "canvas") return void room.canvas?.pick();
    const target = found[Math.floor(Math.random() * found.length)];
    if (target) show(target);
  };
  const pause = () => {
    room.setPaused(!paused);
    // Told within the press, which a phone may ask for before it plays.
    room.canvas?.setPaused(!paused);
    if (paused && view === "grid") list.current?.querySelectorAll("video").forEach((video) => void video.play().catch(() => {}));
  };

  // --- Keys, wherever the focus is.
  const keys = useRef<(event: KeyboardEvent) => void>(undefined);
  useEffect(() => {
    keys.current = (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      // What is open has its own keys.
      if (document.querySelector(":popover-open, dialog[open]")) return;
      const target = event.target as HTMLElement;
      const typing = !!target.closest?.("input:not([type=radio]), textarea, select");
      if (event.key === "/" && !typing && entries.length) {
        event.preventDefault();
        breath.current?.open();
        search.current?.focus();
      } else if (event.key === "Escape") {
        if (typing) return;
        if (going.current) stay();
        else if (filtering) clear();
        else if (sheet && open) breath.current?.close();
        else void room.canvas?.back();
      } else if (view === "canvas" && room.canvas && !typing) {
        const direction = DIRECTIONS[event.key];
        if (direction && !target.closest("input")) {
          event.preventDefault();
          stepping.current = true;
          room.canvas.step(direction);
        } else if (event.key === "Enter" && target === document.body && front) enter(front);
      }
    };
  });
  // Heard only while this page is in the document: gone from it, it would still answer a key
  // that is the theme's page's by then (the same there).
  useLayoutEffect(() => {
    const press = (event: KeyboardEvent) => keys.current?.(event);
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const focusLink = (entry: Entry, event: FocusEvent<HTMLAnchorElement>) => {
    if (view !== "canvas" || !room.canvas) return;
    const seen = event.target.matches(":focus-visible") && (!following.current || byKeys());
    room.canvas.setRing(seen);
    if (seen && !following.current) {
      stepping.current = false;
      void room.canvas.flyTo(entry.slug);
    }
  };
  const blurLink = (event: FocusEvent<HTMLAnchorElement>) => {
    if (!list.current?.contains(event.relatedTarget)) room.canvas?.setRing(false);
  };

  // A theme the visitor rests on is fetched before it is pressed.
  const resting = view === "canvas" ? front : rested;
  useEffect(() => {
    if (!resting) return;
    const soon = window.setTimeout(() => fetchAhead(resting), view === "canvas" ? 700 : 150);
    return () => window.clearTimeout(soon);
  }, [resting, view, fetchAhead]);

  // The number of results, said once for each search.
  const spoke = useRef(false);
  useEffect(() => {
    if (!filtering && !spoke.current) return;
    const soon = window.setTimeout(() => {
      spoke.current = filtering;
      const count = (JSON.parse(gathering) as string[] | null)?.length;
      setSaid(count === undefined ? "All themes are shown." : count === 0 ? "No theme fits that yet." : count === 1 ? "1 theme matches." : `${count} themes match.`);
    }, 500);
    return () => window.clearTimeout(soon);
  }, [gathering, filtering]);

  // The room takes the colour of the theme in front, or of the one rested on.
  const accent = entries.find((entry) => entry.slug === (view === "canvas" ? front : rested))?.accent;

  return (
    <div
      ref={page}
      className="gallery"
      data-view={view}
      data-first={first || undefined}
      data-dissolve={dissolving || undefined}
      data-ready={(!!room.canvas && room.ready) || undefined}
      data-sheet={(sheet && !!start && open) || undefined}
      data-flying={flying || undefined}
      data-empty={entries.length === 0 || undefined}
      style={accent ? ({ "--light": accent } as CSSProperties) : undefined}
    >
      <Navbar
        open={start ? open : undefined}
        sheet={sheet}
        breath={breath}
        search={search}
        query={query}
        found={found.length}
        counts={counts}
        onSearch={(q) => ask({ ...query, q }, true)}
        onSubmit={submit}
        onToggle={(group: Group, value) => ask(toggle(query, group, value as never))}
        onClear={clear}
        onPick={pick}
        paused={paused}
        onPause={pause}
        onHow={(from, back) => {
          how.current?.showModal();
          // On a laptop the bar stays while it is read, so that it can go back into its button.
          if (!sheet) breath.current?.hold("menu", true);
          if (how.current) growDialog(how.current, from, back);
        }}
        pressedOnMenu={pressedOnMenu}
        empty={entries.length === 0}
        away={flying}
      />
      <main>
        <div ref={opening} className="opening" onAnimationEnd={() => setDissolved(true)}>
          <h1 className="type-display">Pick a look. Your agent builds it.</h1>
          <p>{lineFor(entries.length)}</p>
        </div>
        <Presence value={filtering && found.length === 0 ? true : undefined}>
          {(_, gone) => (
            <div className="nothing presence" {...gone}>
              <p className="type-title">No theme fits that yet.</p>
              <button type="button" className="pill pill-main" onClick={clear}>
                Clear search and filters
              </button>
            </div>
          )}
        </Presence>
        <Grid
          list={list}
          entries={entries}
          found={foundSlugs}
          picked={view === "grid" ? picked : null}
          seen={view === "grid"}
          hidden={view === "canvas"}
          mine={mine}
          playing={view === "grid" && !paused}
          onRefused={() => room.setPaused(true)}
          onOpen={openLink}
          onFocus={focusLink}
          onBlur={blurLink}
          onRest={setRested}
        />
      </main>
      <Footer away={flying} />
      <HowItWorks sheet={how} onClose={() => breath.current?.hold("menu", false)} />
      <p className="sr-only" role="status">
        {said}
      </p>
    </div>
  );
}
