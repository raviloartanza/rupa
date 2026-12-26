"use client";

// The room behind the shell's pages. The canvas is built here, in the layout, the first time
// the gallery asks for it, and stays while the visitor is inside a theme, asleep under its
// page, so that the way back is instant (docs/ARCHITECTURE.md, Flight). The canvas and
// three.js are fetched only then.
import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CanvasEvents, CanvasHandle, CanvasOptions } from "../canvas/types";
import "./room.css";
import { followSystem } from "./use-mode";

const CanvasView = dynamic(() => import("../canvas/canvas-view").then((module) => module.CanvasView), { ssr: false });

/** What the gallery hears from the canvas while it is on the screen. */
export type Listener = CanvasEvents & { onUnsupported?(): void };
export type Options = Omit<CanvasOptions, keyof CanvasEvents>;

export type Room = {
  /** The canvas, once built. */
  canvas: CanvasHandle | null;
  /** It has drawn its first picture. */
  ready: boolean;
  /** It could not run, was lost, or was too slow: the grid stays for this visit. */
  failed: boolean;
  /** The visitor's switch, or what the browser refused; unset until either has spoken. */
  paused: boolean | undefined;
  setPaused(paused: boolean): void;
  /** Builds the canvas, the first time it is asked. */
  build(options: Options): void;
  listen(listener: Listener): () => void;
  /** In sight, or out of it. */
  show(on: boolean): void;
  /** Gives the canvas up for good: the grid takes over. */
  giveUp(): void;
  /** Flies into a panel, whose picture melts into that ground on the way. */
  enter(slug: string, ground: string): Promise<boolean>;
  /** Stands the canvas in front of the page that comes under it while it flies. */
  over(): void;
  /** The ground of the theme's page now, which the way back melts out of. */
  into(ground: string): void;
  /** Resolves once the flight under way, if any, has ended. */
  landed(): Promise<unknown>;
  /** A theme's page is up: once the flight has landed the canvas sleeps under it, after so
      many milliseconds more. What it gives back says that the page has gone. */
  visit(slug: string, after?: number): () => void;
  /** The theme whose page was seen last, which the way back flies out of. */
  visited(): string | undefined;
  /** Fades the canvas in over a theme's page, before the way back to the gallery. */
  cover(): Promise<void>;
  uncover(): void;
  /** Gathers what matches, as JSON: a list of slugs, or null for all. Told once. */
  gather(matches: string): void;
};

const RoomContext = createContext<Room | null>(null);

export const useRoom = () => useContext(RoomContext);

export function RoomProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<Options>();
  const [canvas, setCanvas] = useState<CanvasHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState<boolean>();
  const [on, setOn] = useState(false);
  const [covering, setCovering] = useState(false);
  const listener = useRef<Listener>({});
  const visited = useRef<string>(undefined);
  const gathered = useRef("null");
  const element = useRef<HTMLDivElement>(null);
  // The handle as it is now, for what is asked between two renderings.
  const handle = useRef<CanvasHandle | null>(null);
  /** The flight under way into a theme. */
  const flight = useRef<Promise<unknown>>(Promise.resolve());
  /** The way back has begun: a flight in that lands now hands nothing over. */
  const turned = useRef(false);
  /** The theme whose page stands now. */
  const standing = useRef<string>(undefined);

  const [calls] = useState(() => ({
    setPaused,
    build(next: Options) {
      gathered.current = JSON.stringify(next.matches ?? null);
      setOptions((was) => was ?? next);
    },
    listen(next: Listener) {
      listener.current = next;
      return () => {
        if (listener.current === next) listener.current = {};
      };
    },
    // Written at once as well: it may have to change in one picture with what is over it.
    show(next: boolean) {
      element.current?.toggleAttribute("data-on", next);
      setOn(next);
    },
    giveUp() {
      setFailed(true);
      setOptions(undefined);
      setReady(false);
      setOn(false);
    },
    enter(slug: string, ground: string) {
      const canvas = handle.current;
      if (!canvas) return Promise.resolve(false);
      canvas.setInto(ground);
      const going = canvas.enter(slug);
      flight.current = going;
      return going;
    },
    over: () => setCovering(true),
    into: (ground: string) => handle.current?.setInto(ground),
    landed: () => flight.current,
    visit(slug: string, after = 0) {
      visited.current = standing.current = slug;
      turned.current = false;
      let late = 0;
      let left = false;
      void flight.current.then(() => {
        if (!left && !turned.current) late = window.setTimeout(() => void handle.current?.reveal(), after);
      });
      return () => {
        left = true;
        standing.current = undefined;
        window.clearTimeout(late);
        // The room is there at once: faded in from nothing, the bare ground would show
        // between the theme and its panel, which holds the same picture.
        void handle.current?.resurface(true);
      };
    },
    visited: () => visited.current,
    cover() {
      if (!handle.current) return Promise.resolve();
      turned.current = true;
      setCovering(true);
      // The camera sets out at once: the slab covers the window for as long as the canvas
      // takes to come back. Asked for after, the canvas tells when it is back.
      void handle.current.back();
      return handle.current.resurface();
    },
    uncover: () => setCovering(false),
    gather(matches: string) {
      if (!handle.current || matches === gathered.current) return;
      gathered.current = matches;
      handle.current.setMatches(JSON.parse(matches) as string[] | null);
    },
  }));

  // The browser's own way back (DESIGN.md, Into the theme). Where it has drawn a transition of
  // its own, as for a swipe on an iPhone, nothing flies. By its button or a key, the router is
  // told only once the canvas is over the theme's page, which melts as on our own way back.
  useEffect(() => {
    let presses = 0;
    let replaying = false;
    const popped = (event: PopStateEvent) => {
      const canvas = handle.current;
      const slug = standing.current;
      if (replaying || !canvas || !slug || !element.current?.hasAttribute("data-on")) return;
      const press = ++presses;
      // Forward again before the theme's page had gone: the camera flies back into it.
      if (window.location.pathname === `/themes/${slug}` && turned.current) {
        turned.current = false;
        setCovering(false);
        return void canvas.enter(slug).then(() => (turned.current ? undefined : canvas.reveal()));
      }
      if (window.location.pathname !== "/" || turned.current) return;
      if (event.hasUAVisualTransition) return canvas.rest();
      event.stopImmediatePropagation();
      void calls.cover().then(() => {
        if (press !== presses) return;
        replaying = true;
        window.dispatchEvent(new PopStateEvent("popstate", { state: event.state }));
        replaying = false;
      });
    };
    window.addEventListener("popstate", popped, true);
    return () => window.removeEventListener("popstate", popped, true);
  }, [calls]);

  // A change of the system's light is spread on every page of the shell, as a press is.
  useEffect(followSystem, []);

  const room = useMemo<Room>(() => ({ ...calls, canvas, ready, failed, paused }), [calls, canvas, ready, failed, paused]);

  return (
    <RoomContext.Provider value={room}>
      <div ref={element} className="room" data-on={on || undefined} data-cover={covering || undefined}>
        {options && (
          <CanvasView
            {...options}
            className="room-canvas"
            onHandle={(made) => {
              handle.current = made;
              setCanvas(made);
              if (!window.__rupaGraphicsCard) return;
              window.__rupaCanvas = made ?? undefined;
              // A test draws in software, where a frame is long: movements keep to the clock.
              void import("../motion").then(({ gsap }) => gsap.ticker.lagSmoothing(0));
            }}
            onReady={() => {
              setReady(true);
              listener.current.onReady?.();
            }}
            onUnsupported={() => {
              calls.giveUp();
              listener.current.onUnsupported?.();
            }}
            onFront={(slug) => listener.current.onFront?.(slug)}
            onPress={(slug) => listener.current.onPress?.(slug)}
            onMove={() => listener.current.onMove?.()}
            onDrag={() => listener.current.onDrag?.()}
            onLeft={() => listener.current.onLeft?.()}
            onPlayRefused={() => {
              setPaused(true);
              listener.current.onPlayRefused?.();
            }}
            onQuality={(step) => listener.current.onQuality?.(step)}
            onTooSlow={() => calls.giveUp()}
            onLost={() => calls.giveUp()}
          />
        )}
      </div>
      {children}
    </RoomContext.Provider>
  );
}
