"use client";

// The canvas with fifteen sample panels and a plain control for each thing it offers, to
// try it by hand and in tests. Address: ?n=3 panels, ?mode=light, ?opening, ?reduced,
// ?entered=toy, ?governor=off, ?strip=0, ?gpu (believe there is a graphics card).

import gsap from "gsap";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CanvasView } from "@/canvas/canvas-view";
import type { CanvasHandle, Direction, Mode } from "@/canvas/types";
import { SAMPLES } from "../../../../tests/fixtures/canvas/panels";
import styles from "./lab.module.css";

declare global {
  interface Window {
    __canvas?: CanvasHandle;
    __canvasLog?: string[];
  }
}

const KINDS = ["Finance", "Media", "Shops", "Work tools"];
const DIRECTIONS: [Direction, string][] = [
  ["left", "←"],
  ["up", "↑"],
  ["down", "↓"],
  ["right", "→"],
];

const never = () => () => {};

export function Lab() {
  // What the page is asked for is known only in the browser.
  const search = useSyncExternalStore(never, () => window.location.search, () => null);
  if (search === null) return null;
  return <Bench key={search} query={new URLSearchParams(search)} />;
}

function Bench({ query }: { query: URLSearchParams }) {
  const count = Math.min(SAMPLES.length, Math.max(1, Number(query.get("n")) || SAMPLES.length));
  const panels = SAMPLES.slice(0, count);
  const [mode, setMode] = useState<Mode>(query.get("mode") === "light" ? "light" : "dark");
  const [reduced, setReduced] = useState(() => query.has("reduced") || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [paused, setPaused] = useState(reduced);
  const [front, setFront] = useState<string | null>(null);
  const [status, setStatus] = useState("starting");
  const [sentence, setSentence] = useState(query.has("opening"));
  const [open, setOpen] = useState(query.get("strip") !== "0");
  const [slow, setSlow] = useState(false);
  const [built, setBuilt] = useState(0);
  const handle = useRef<CanvasHandle | null>(null);
  const line = useRef<HTMLHeadingElement>(null);
  const saved = useRef<{ column: number; row: number } | null>(null);

  if (query.has("gpu")) window.__rupaGraphicsCard = true;

  const log = useCallback((what: string) => {
    (window.__canvasLog ??= []).push(what);
    setStatus(what);
  }, []);

  // Work that leaves less than a frame's time, to watch quality step down.
  useEffect(() => {
    if (!slow) return;
    let frame = requestAnimationFrame(function burn() {
      const until = performance.now() + 36;
      while (performance.now() < until) {}
      frame = requestAnimationFrame(burn);
    });
    return () => cancelAnimationFrame(frame);
  }, [slow]);

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return;
      const direction = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[event.key] as Direction | undefined;
      if (direction) {
        event.preventDefault();
        handle.current?.step(direction);
      } else if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) void handle.current?.enter();
      else if (event.key === "Escape") void handle.current?.back();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);

  // A machine that draws in software takes long over a frame. Tweens keep to the clock all
  // the same, so that what is tried here ends when it should.
  useEffect(() => gsap.ticker.lagSmoothing(0), []);

  const view = () => handle.current!;

  return (
    <main className={styles.lab} data-mode={mode}>
      <CanvasView
        key={built}
        className={styles.room}
        panels={panels}
        mode={mode}
        reducedMotion={reduced}
        paused={paused}
        entered={query.get("entered")}
        opening={query.has("opening") ? () => line.current?.getBoundingClientRect() ?? null : false}
        governor={query.get("governor") !== "off"}
        onHandle={(made) => {
          handle.current = made;
          window.__canvas = made ?? undefined;
        }}
        onUnsupported={(reason) => log(`unsupported: ${reason}`)}
        onReady={() => log("ready")}
        onFront={(slug) => {
          setFront(slug);
          (window.__canvasLog ??= []).push(`front ${slug}`);
        }}
        onPress={(slug) => {
          log(`press ${slug}`);
          void view().enter(slug);
        }}
        onMove={() => {
          log("move");
          setSentence(false);
        }}
        onEntered={(slug) => log(`entered ${slug}`)}
        onLeft={() => log("left")}
        onPlayRefused={() => {
          setPaused(true);
          log("play refused");
        }}
        onQuality={(step) => log(`quality ${step}`)}
        onTooSlow={() => log("too slow")}
        onLost={() => log("lost")}
      />

      {query.has("opening") && (
        <h1 ref={line} className={styles.sentence} data-gone={!sentence || undefined}>
          Pick a look. Your agent builds it.
        </h1>
      )}

      {!open && (
        <button type="button" className={styles.opener} onClick={() => setOpen(true)} aria-label="Show the controls">
          +
        </button>
      )}
      <div className={styles.strip} hidden={!open}>
        <output className={styles.status} data-testid="status">
          {front ?? "nothing"} · {status}
        </output>
        <div>
          {DIRECTIONS.map(([direction, sign]) => (
            <button key={direction} type="button" aria-label={`Step ${direction}`} onClick={() => view().step(direction)}>
              {sign}
            </button>
          ))}
          <button type="button" onClick={() => void view().pick().then((slug) => slug && log(`picked ${slug}`))}>
            Pick
          </button>
          <button type="button" onClick={() => void view().enter()}>
            Enter
          </button>
          <button type="button" onClick={() => void view().back()}>
            Back
          </button>
          <button type="button" onClick={() => void view().reveal()}>
            Reveal
          </button>
        </div>
        <div>
          <select
            aria-label="Fly to"
            value=""
            onChange={(event) => void view().flyTo(event.target.value).then((arrived) => arrived && log(`flew ${event.target.value}`))}
          >
            <option value="">Fly to…</option>
            {panels.map((panel) => (
              <option key={panel.slug} value={panel.slug}>
                {panel.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Match"
            defaultValue="all"
            onChange={(event) => {
              const kind = event.target.value;
              if (kind === "all") return view().setMatches(null);
              view().setMatches(panels.filter((panel) => panel.kinds.includes(kind)).map((panel) => panel.slug));
            }}
          >
            <option value="all">All panels</option>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
            <option value="Nothing">Nothing</option>
          </select>
        </div>
        <div>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => {
              view().setPaused(!paused);
              setPaused(!paused);
            }}
          >
            {paused ? "Play" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = mode === "dark" ? "light" : "dark";
              setMode(next);
              view().setMode(next);
            }}
          >
            {mode === "dark" ? "Light" : "Dark"}
          </button>
          <button
            type="button"
            aria-pressed={reduced}
            onClick={() => {
              view().setReducedMotion(!reduced);
              setReduced(!reduced);
            }}
          >
            Reduced motion
          </button>
        </div>
        <div>
          <button type="button" onClick={() => (saved.current = view().getPlace())}>
            Save place
          </button>
          <button type="button" onClick={() => saved.current && view().setPlace(saved.current)}>
            Restore
          </button>
          <button type="button" onClick={() => view().sleep()}>
            Sleep
          </button>
          <button type="button" onClick={() => view().wake()}>
            Wake
          </button>
          <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>
            Slow device
          </button>
          {/* Takes the canvas down and builds it again, with the look as it now is. */}
          <button type="button" onClick={() => setBuilt(built + 1)}>
            Rebuild
          </button>
          <a href="?opening">Opening</a>
          <button type="button" onClick={() => setOpen(false)}>
            Hide
          </button>
        </div>
      </div>
    </main>
  );
}
