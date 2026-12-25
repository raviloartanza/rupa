"use client";

// The gallery (PRD, FR-01 to FR-11): the home page a visitor explores. The server sends the
// grid; where the device can draw it, the canvas takes over in the room behind the page
// (shell/room.tsx). This page holds what the visitor asked for, and tells the canvas.
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent } from "react";
import { canvasRefusal, type Refusal } from "../../canvas/support";
import type { Box, Direction } from "../../canvas/types";
import { measuring } from "../../meter";
import { growDialog } from "../../motion/morph";
import { Presence } from "../give";
import { useRoom, type Listener, type Options } from "../room";
import { arrived, cross, handPreview, markInside } from "../theme-page/handoff";
import { lookKey } from "../theme-page/look";
import { useMedia } from "../theme-page/use-media";
import { useClient } from "../use-client";
import { useMode } from "../use-mode";
import { ARRANGEMENT_KEY, readArrangement, SEEN_KEY, type Arrangement } from "./arrangement";
import { createBreath, type Breath } from "./breath";
import { byKeys } from "./by-keys";
import type { Entry } from "./entries";
import { countsOf, firstOf, isOn, LABELS, matching, NOTHING, readQuery, toggle, writeQuery, type Group, type Query } from "./find";
import { Grid } from "./grid";
import { HowItWorks } from "./how-it-works";
import { LEFT_KEY, readLeft, writeLeft } from "./left";
import { Navbar } from "./navbar";
import "./gallery.css";

/** What stands for "not read yet": the server knows neither address, device, nor storage. */
const SERVER = "server";
const MARK = "Yours";
/** A tablet and a phone, where the open navbar is a sheet. */
const SHEET = "(max-width: 1023px)";
const DIRECTIONS: Partial<Record<string, Direction>> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
/** The longest the grid waits for the panels to fly into its places. */
const MORPH_AT_MOST = 2500;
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

type Facts = [search: string, refusal: Refusal | null, arrangement: string | null, seen: boolean, mine: string[]];

/** What only the browser knows, as one string, so that it can be read as a store. */
const facts = (entries: readonly Entry[]) =>
  JSON.stringify([
    window.location.search,
    canvasRefusal(),
    kept(() => localStorage, ARRANGEMENT_KEY),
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
    setStart({ query: found, first: !client[3] && !isOn(found) && !visited() });
    setQuery(found);
  }

  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const sheet = useMedia(SHEET);
  const dark = useMedia("(prefers-color-scheme: dark)");
  const mode = useMode();
  const lit = mode === "light" || (mode === "system" && !dark);

  const [choice, setChoice] = useState<Arrangement>();
  const [morph, setMorph] = useState<"to-grid" | "to-canvas">();
  const [moved, setMoved] = useState(false);
  // Back from a theme, the bar comes once the room is in sight again.
  const [flying, setFlying] = useState(() => !!visited() && !!room.canvas);
  const [front, setFront] = useState<string | null>(null);
  const [rested, setRested] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const [said, setSaid] = useState("");

  const arrangement = choice ?? readArrangement(client?.[2], reduced);
  const capable = !!client && client[1] === null;
  const possible = capable && entries.length > 0 && !room.failed;
  const wants = possible && arrangement === "canvas";
  const paused = room.paused ?? (reduced || client?.[1] === "saves-data");
  const view = !start ? "served" : morph && !room.failed ? morph : wants ? (room.canvas && room.ready ? "canvas" : "coming") : "grid";

  const found = useMemo(() => matching(entries, query), [entries, query]);
  const foundSlugs = useMemo(() => new Set(found.map((entry) => entry.slug)), [found]);
  const counts = useMemo(() => countsOf(entries, query), [entries, query]);
  const filtering = isOn(query);
  const gathering = filtering ? JSON.stringify(found.map((entry) => entry.slug)) : "null";
  const marked = client?.[4].join(" ") ?? "";
  const mine = useMemo(() => new Set(marked.split(" ").filter(Boolean)), [marked]);
  const first = !!start?.first && !moved;
  /** The sentence of a first visit has just been moved past, and is still dissolving. */
  const [dissolved, setDissolved] = useState(false);
  const dissolving = !!start?.first && moved && !dissolved;

  const gallery = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const how = useRef<HTMLDialogElement>(null);
  const breath = useRef<Breath>(undefined);
  const writing = useRef<{ timer: number; write: () => void }>(undefined);
  /** The arrow keys moved the room last: the focus goes with what comes to the front. */
  const stepping = useRef(false);
  /** The focus is being moved to where the room already is. */
  const following = useRef(false);

  // A crossing from a theme's page is drawn once this one stands.
  useLayoutEffect(arrived, []);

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
  const enter = (slug: string) => {
    if (!room.canvas) return;
    router.prefetch(`/themes/${slug}`);
    setFlying(true);
    breath.current?.drag();
    void room.canvas.enter(slug).then((arrived) => arrived || setFlying(false));
  };
  const openLink = (entry: Entry, event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    if (view === "canvas") {
      event.preventDefault();
      enter(entry.slug);
      return;
    }
    flush();
    // From the grid there is no flight, but the panel grows into the theme, and the preview
    // that plays goes with the visitor.
    const video = event.currentTarget.querySelector("video");
    if (video) handPreview(entry.slug, video);
    else markInside();
    const box = event.currentTarget.querySelector<HTMLElement>(".picture-box");
    event.preventDefault();
    cross(() => router.push(`/themes/${entry.slug}`), box);
  };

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
        // A press beside the open sheet closes it, and does no more.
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
        breath.current?.drag();
      },
      onEntered(slug, video) {
        leave();
        if (video) handPreview(slug, video);
        else markInside();
        router.push(`/themes/${slug}`, { scroll: false });
      },
      onLeft() {
        setFlying(false);
        const slug = visited();
        if (slug) follow(slug);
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
        onEntered: (slug, video) => hear.current.onEntered?.(slug, video),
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
          mark: mine.has(entry.slug) ? MARK : undefined,
          desktop: entry.desktop,
          mobile: entry.mobile,
        })),
        mode: lit ? "light" : "dark",
        paused,
        reducedMotion: reduced,
        place: left?.place ?? null,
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
    if (view === "canvas" || view === "to-grid") room.show(true);
    else if (view === "coming") room.show(false);
    else if (view === "grid") {
      room.show(false);
      room.canvas?.sleep();
    }
  }, [view, room]);

  // Back from a theme's page, the canvas flies out of it to where it was left.
  const flown = useRef(false);
  useEffect(() => {
    if (flown.current || view !== "canvas" || !room.canvas) return;
    flown.current = true;
    room.uncover();
    keep(() => localStorage, SEEN_KEY, "1");
    if (visited()) void room.canvas.back().then(() => setFlying(false));
    else room.canvas.wake();
  }, [view, room, visited]);

  useEffect(() => room.gather(gathering), [gathering, room]);
  useEffect(() => room.canvas?.setMode(lit ? "light" : "dark"), [lit, room.canvas]);
  useEffect(() => room.canvas?.setPaused(paused), [paused, room.canvas]);
  useEffect(() => room.canvas?.setReducedMotion(reduced), [reduced, room.canvas]);
  useEffect(() => room.canvas?.setMarks([...mine], MARK), [mine, room.canvas]);

  // --- Between canvas and grid ("Canvas to grid"): the panels fly into the grid's places,
  // or out of them.
  useEffect(() => {
    if (!morph || !room.canvas || !room.ready) return;
    let turned = false;
    const boxes: Box[] = [...list.current!.querySelectorAll<HTMLAnchorElement>("li:not([hidden]) > a")].map((link) => {
      const { left, top, width, height } = link.querySelector(".picture-box")!.getBoundingClientRect();
      return { slug: link.dataset.slug!, left, top, width, height };
    });
    if (morph === "to-canvas") room.show(true);
    // Said to the styles alone (gallery.css): what has landed, and what is drawn under it.
    const root = gallery.current!;
    delete root.dataset.landed;
    const land = () => {
      if (turned) return;
      if (morph === "to-grid") root.dataset.landed = "";
      setMorph(undefined);
    };
    let uncover = () => {};
    const uncovered = new Promise<void>((done) => (uncover = done));
    void (morph === "to-grid" ? room.canvas.lineUp(boxes) : room.canvas.spread(boxes, uncovered)).then((arrived) => arrived && land());
    // Drawn standing in the boxes, the canvas is waited for until it is on the screen: two
    // frames on. Only then may the grid give way to it, or a slow device shows bare ground.
    // And only once the grid has gone do the panels move, or they would be seen twice.
    let drawn = 0;
    const giveWay = () => {
      root.dataset.spread = "";
      void Promise.allSettled(list.current!.getAnimations().map((going) => going.finished)).then(uncover);
    };
    if (morph === "to-canvas") drawn = requestAnimationFrame(() => (drawn = requestAnimationFrame(giveWay)));
    // No movement makes a visitor wait, however slowly a device draws it.
    const late = window.setTimeout(land, MORPH_AT_MOST);
    return () => {
      turned = true;
      window.clearTimeout(late);
      cancelAnimationFrame(drawn);
      // Cut short, nothing is left to wait for.
      uncover();
      delete root.dataset.spread;
    };
    // `room` changes as the canvas does, which the two named here already say.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [morph, room.canvas, room.ready]);

  const arrange = (next: Arrangement) => {
    if (next === arrangement) return;
    keep(() => localStorage, ARRANGEMENT_KEY, next);
    setMoved(true);
    setChoice(next);
    if (next === "grid") {
      window.scrollTo(0, 0);
      setMorph(view === "canvas" || view === "to-canvas" ? "to-grid" : undefined);
    } else setMorph("to-canvas");
  };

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
        if (filtering) clear();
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
  useEffect(() => {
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
    const soon = window.setTimeout(
      () => {
        router.prefetch(`/themes/${resting}`);
        const address = `/frame/${resting}`;
        if (document.head.querySelector(`link[href="${address}"]`)) return;
        document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: address }));
      },
      view === "canvas" ? 700 : 150,
    );
    return () => window.clearTimeout(soon);
  }, [resting, view, router]);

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
      ref={gallery}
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
        arrangement={possible || !client ? arrangement : "grid"}
        canCanvas={possible || !client}
        onArrange={arrange}
        paused={paused}
        onPause={pause}
        onHow={() => {
          how.current?.showModal();
          if (how.current) growDialog(how.current, document.querySelector(".nav-how"));
        }}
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
      <HowItWorks sheet={how} />
      <p className="sr-only" role="status">
        {said}
      </p>
    </div>
  );
}
