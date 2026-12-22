"use client";

// The frame of the fitting room (PRD, FR-07, FR-08, FR-10): the theme on a page of its
// own, at laptop or phone width, scaled to the room it has. It is reached by message
// only. Over it the curtain, and the chalk line of a change.

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { flushSync } from "react-dom";
import type { Settings, Theme } from "../../engine/types";
import { CURTAIN_CHANGE, CURTAIN_WAIT, DURATION, isReduced, PLEATS } from "../../motion";
import { travelled } from "../travel";
import { drawAside, drawClosed } from "./curtain";
import { fittingSearch } from "./fitting";
import { pass } from "./pass";

export const VIEWS = { landing: "Landing", app: "App screen" } as const;
export type View = keyof typeof VIEWS;
export type Width = "laptop" | "phone";

const LAPTOP = 1440;
const PHONE = { width: 390, height: 844 };

export type StageHandle = {
  /** Sends the settings to the frame: behind a chalk line, or directly while a value slides. */
  show: (settings: Settings, direct: boolean) => void;
  /** Runs a change of width, taking the frame in or letting it out. */
  resize: (change: () => void) => void;
};

type Props = {
  theme: Theme;
  view: View;
  width: Width;
  /** The window is a phone's: the frame fills it. */
  narrow: boolean;
  /** The settings in wear; unknown until the address and the storage have been read. */
  settings: Settings | undefined;
  ref: Ref<StageHandle>;
};

/** Sets the frame to the size it keeps, as custom properties of its box. */
function fit(stage: HTMLElement, box: HTMLElement, width: Width, narrow: boolean) {
  const style = getComputedStyle(stage);
  const room = {
    width: stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    height: stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  };
  let inner: { width: number; height: number; scale: number };
  if (width === "laptop") {
    const scale = room.width / LAPTOP;
    inner = { width: LAPTOP, height: room.height / scale, scale };
  } else if (narrow) {
    inner = { ...room, scale: 1 };
  } else {
    const scale = Math.min(1, room.width / PHONE.width);
    inner = { width: PHONE.width, height: Math.min(PHONE.height, room.height / scale), scale };
  }
  box.style.width = `${inner.width * inner.scale}px`;
  box.style.height = `${inner.height * inner.scale}px`;
  box.style.setProperty("--inner-width", `${inner.width}px`);
  box.style.setProperty("--inner-height", `${inner.height}px`);
  box.style.setProperty("--scale", String(inner.scale));
}

export function Stage({ theme, view, width, narrow, settings, ref }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const latest = useRef(settings);
  // The frame is opened once its size is known: resized after, everything in it jumps.
  const [sized, setSized] = useState(false);
  // The view in the frame, with the address it was opened at: a later setting reaches it
  // by message, so the address is not written again.
  const [opened, setOpened] = useState<{ view: View; src: string }>();
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  const post = () => frame.current?.contentWindow?.postMessage({ type: "rupa:settings", settings: latest.current }, window.location.origin);

  useLayoutEffect(() => {
    latest.current = settings;
  }, [settings]);

  // Fitted at once, so that a change of width is taken in within the same drawing; the
  // observer, which speaks once as it begins, says that the size is known.
  useLayoutEffect(() => {
    const measure = () => fit(stage.current!, box.current!, width, narrow);
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      setSized(true);
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [width, narrow]);

  if (sized && settings && !opened) setOpened({ view, src: `/frame/${theme.slug}/${view}${fittingSearch(theme, settings)}` });

  // Only the frame this opened is heard.
  useEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !frame.current || event.source !== frame.current.contentWindow) return;
      const data: unknown = event.data;
      if (typeof data !== "object" || data === null || !("type" in data) || data.type !== "rupa:ready") return;
      post();
      setReady(true);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);

  // The curtain does not wait for a frame that never says it is ready.
  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => setReady(true), CURTAIN_WAIT * 1000);
    return () => window.clearTimeout(timer);
  }, [opened]);

  // Ready, and nothing still travelling to here: the curtain draws aside.
  useEffect(() => {
    if (!ready || !opened) return;
    let movement: ReturnType<typeof drawAside> | undefined;
    let gone = false;
    void travelled().then(() => {
      if (gone) return;
      if (isReduced()) return void (curtain.current!.dataset.drawn = "");
      movement = drawAside(curtain.current!, first.current ? DURATION.scene : CURTAIN_CHANGE / 2);
      first.current = false;
    });
    return () => {
      gone = true;
      movement?.kill();
    };
  }, [ready, opened]);

  // Another view: the curtain closes, the frame changes behind it, and it opens again.
  const closing = useRef(false);
  useEffect(() => {
    if (!opened) return;
    if (view === opened.view) {
      // Changed back before the curtain had closed.
      if (!closing.current) return;
      closing.current = false;
      const movement = drawAside(curtain.current!, CURTAIN_CHANGE / 2);
      return () => void movement.kill();
    }
    const swap = () => {
      closing.current = false;
      setReady(false);
      setOpened({ view, src: `/frame/${theme.slug}/${view}${fittingSearch(theme, latest.current!)}` });
    };
    if (isReduced()) return swap();
    closing.current = true;
    const movement = drawClosed(curtain.current!, CURTAIN_CHANGE / 2);
    void movement.then(swap);
    return () => void movement.kill();
  }, [view, opened, theme]);

  useImperativeHandle(
    ref,
    () => ({
      show(next, direct) {
        latest.current = next;
        // Behind the curtain, or while a value slides, there is nothing to run across.
        if (direct || curtain.current!.dataset.drawn === undefined) return post();
        pass(isReduced() ? "fade" : "chalk", box.current!, line.current!, post);
      },
      resize(change) {
        pass(isReduced() ? "fade" : "resize", box.current!, line.current!, () => flushSync(change));
      },
    }),
    [],
  );

  const pleats = narrow ? PLEATS.phone : PLEATS.half;
  return (
    <div ref={stage} className="stage">
      <div ref={box} className="frame-box" data-ready={ready || undefined} data-width={width}>
        {opened && (
          <iframe
            key={opened.view}
            ref={frame}
            src={opened.src}
            title={`${theme.name}, ${VIEWS[opened.view].toLowerCase()}`}
            onLoad={post}
          />
        )}
        <div ref={curtain} className="curtain" aria-hidden="true">
          {(narrow ? ["left"] : ["left", "right"]).map((side) => (
            <div key={side} className="curtain-half" data-side={side}>
              {Array.from({ length: pleats }, (_, i) => (
                <span key={i} className="pleat">
                  <span className="pleat-fold" />
                </span>
              ))}
            </div>
          ))}
        </div>
        <span ref={line} className="pass-line" aria-hidden="true" />
      </div>
    </div>
  );
}
