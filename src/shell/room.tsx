"use client";

// The room behind the shell's pages, and the frame that is carried in front of them. The canvas
// is built here, in the layout, the first time the gallery asks for it, and stays while the
// visitor is inside a theme, asleep under its page, so that the way back is instant
// (docs/ARCHITECTURE.md, Flight). The canvas and three.js are fetched only then.
import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CanvasEvents, CanvasHandle, CanvasOptions } from "../canvas/types";
import { createCarrier, type Carrier } from "./carrier";
import "./room.css";
import { followSystem } from "./use-mode";
import { createWay, type Way } from "./way";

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
  /** Hears the browser's own steps, before the router takes a page away. */
  onStep(hear: (event: PopStateEvent) => void): () => void;
  /** In sight, or out of it. */
  show(on: boolean): void;
  /** Gives the canvas up for good: the grid takes over. */
  giveUp(): void;
  /** Into a theme and out of it (shell/way.ts). */
  way: Way;
  /** The frame there is, and what carries it; made when first asked for. */
  carrier(): Carrier;
  /** A theme's page is up: once the way to it has ended the canvas sleeps under it. What it
      gives back says that the page has gone. */
  visit(slug: string): () => void;
  /** The theme whose page was seen last, which the way back comes out of. */
  visited(): string | undefined;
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
  const listener = useRef<Listener>({});
  const visited = useRef<string>(undefined);
  const gathered = useRef("null");
  const element = useRef<HTMLDivElement>(null);
  /** The theme whose page stands now. */
  const standing = useRef<string>(undefined);

  const [calls] = useState(() => {
    // The canvas as it is now, for what is asked between two renderings.
    let handle: CanvasHandle | null = null;
    // Appended after the pages, so that in the order of the keyboard a theme's dock comes before
    // its frame. It is not React's: a frame moved in the document loads anew.
    let made: Carrier | null = null;
    let step: ((event: PopStateEvent) => void) | undefined;
    const carrier = () => (made ??= createCarrier(document.body.appendChild(Object.assign(document.createElement("div"), { className: "carrier" }))));
    const way = createWay({ carrier, held: () => made, canvas: () => handle });
    return {
      setPaused,
      way,
      carrier,
      handOver(canvas: CanvasHandle | null) {
        handle = canvas;
      },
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
      onStep(hear: (event: PopStateEvent) => void) {
        step = hear;
        return () => {
          if (step === hear) step = undefined;
        };
      },
      stepped(event: PopStateEvent) {
        step?.(event);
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
      visit(slug: string) {
        visited.current = standing.current = slug;
        const gone = way.visit(slug);
        let left = false;
        void way.landed().then(() => {
          if (!left && !way.leaving) handle?.sleep();
        });
        return () => {
          left = true;
          standing.current = undefined;
          gone();
        };
      },
      visited: () => visited.current,
      gather(matches: string) {
        if (!handle || matches === gathered.current) return;
        gathered.current = matches;
        handle.setMatches(JSON.parse(matches) as string[] | null);
      },
    };
  });

  // The browser's own steps, heard here: this stands before the router does, and hears each
  // one while the page it leaves is still there. Back from a theme's page, that page dims;
  // where the browser has drawn a transition of its own, as for a swipe on an iPhone, the
  // gallery stands there at once, with no dark (DESIGN.md, Into the theme).
  useEffect(() => {
    const popped = (event: PopStateEvent) => {
      if (standing.current && window.location.pathname === "/") {
        if (event.hasUAVisualTransition) calls.way.cut();
        else void calls.way.back();
      }
      calls.stepped(event);
    };
    window.addEventListener("popstate", popped, true);
    return () => window.removeEventListener("popstate", popped, true);
  }, [calls]);

  // A change of the system's light is spread on every page of the shell, as a press is.
  useEffect(followSystem, []);

  const room = useMemo<Room>(() => ({ ...calls, canvas, ready, failed, paused }), [calls, canvas, ready, failed, paused]);

  return (
    <RoomContext.Provider value={room}>
      <div ref={element} className="room" data-on={on || undefined}>
        {options && (
          <CanvasView
            {...options}
            className="room-canvas"
            onHandle={(made) => {
              calls.handOver(made);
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
