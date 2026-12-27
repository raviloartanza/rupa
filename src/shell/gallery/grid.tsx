"use client";

// The themes as a list of links with their stills, dressed as the grid (PRD, FR-03). It is
// what the server sends, what search engines and screen readers read, and what stays where
// the canvas does not run. While the canvas is on the screen it is kept, out of sight.
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type FocusEvent, type MouseEvent, type RefObject } from "react";
import { toHold } from "../../canvas/hold";
import type { Entry } from "./entries";
import { Icon } from "../icon";
import { LABELS } from "./find";

type Props = {
  list: RefObject<HTMLUListElement | null>;
  entries: readonly Entry[];
  /** Those that match; the others are not shown. */
  found: ReadonlySet<string>;
  /** The one "Pick for me" or a search has just brought the visitor to. */
  picked: string | null;
  /** The grid is what is seen: its panels move as they are gathered. */
  seen: boolean;
  /** The canvas stands in its place, and holds the previews itself. */
  hidden: boolean;
  /** Themes this browser holds a look of. */
  mine: ReadonlySet<string>;
  /** The previews move: the grid is in sight and nothing has paused them. */
  playing: boolean;
  /** The browser would not play without a press, as a phone saving its battery will not. */
  onRefused(): void;
  onOpen(entry: Entry, event: MouseEvent<HTMLAnchorElement>): void;
  onFocus(entry: Entry, event: FocusEvent<HTMLAnchorElement>): void;
  onBlur(event: FocusEvent<HTMLAnchorElement>): void;
  onRest(slug: string | null): void;
};

export function Grid({ list, entries, found, picked, seen, hidden, mine, playing, onRefused, onOpen, onFocus, onBlur, onRest }: Props) {
  useGathering(list, found, seen);
  const refused = useRef(onRefused);
  useEffect(() => {
    refused.current = onRefused;
  });
  usePlayback(list, entries, playing, hidden, found, refused);

  return (
    <ul ref={list} className="themes" aria-label="Themes">
      {entries.map((entry, i) => (
        // The theme's accent is the light it throws when it is rested on.
        <li key={entry.slug} data-theme={entry.slug} data-picked={picked === entry.slug || undefined} style={{ "--accent": entry.accent } as CSSProperties}>
          {/* Within the application, so that the preview that plays and the place held go
              with the visitor. A theme's page is fetched as it is rested on, not before. */}
          <Link
            href={`/themes/${entry.slug}`}
            prefetch={false}
            data-slug={entry.slug}
            onClick={(event) => onOpen(entry, event)}
            onFocus={(event) => onFocus(entry, event)}
            onBlur={onBlur}
            onPointerEnter={() => onRest(entry.slug)}
            onPointerLeave={() => onRest(null)}
          >
            <span className="picture-box">
              <picture>
                <source media="(max-width: 767px)" srcSet={entry.mobile.still} />
                {/* The still is the recorder's own AVIF, already the size it is shown at. */}
                <img
                  src={entry.desktop.still}
                  alt=""
                  width={entry.desktop.width}
                  height={entry.desktop.height}
                  loading={i < 4 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                />
              </picture>
            </span>
            <span className="panel-name">
              {entry.name}
              {mine.has(entry.slug) && (
                <>
                  <Icon name="pencil" size={14} />
                  <span className="sr-only">Changed by you</span>
                </>
              )}
            </span>
            <span className="panel-kinds type-label">{entry.kinds.map((kind) => LABELS.kind[kind]).join(" · ")}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Those that do not match are taken out, and the others gather into their places
 * (DESIGN.md, Effects). React does not hold which are out: what moves them has to see the
 * grid before it changes. GSAP is fetched once the page is up, so that the served page
 * does not wait for it; until it is there, the change is at once.
 */
function useGathering(list: RefObject<HTMLUListElement | null>, found: ReadonlySet<string>, seen: boolean) {
  const motion = useRef<typeof import("../../motion")>(undefined);
  useEffect(() => {
    void import("../../motion").then((module) => (motion.current = module));
  }, []);

  useLayoutEffect(() => {
    const items = [...(list.current?.querySelectorAll<HTMLLIElement>("li") ?? [])];
    const changing = items.filter((item) => item.hasAttribute("data-out") === found.has(item.dataset.theme!));
    if (!changing.length) return;
    const after = seen ? motion.current?.gathering(items, list.current!) : undefined;
    for (const item of changing) item.toggleAttribute("data-out", !found.has(item.dataset.theme!));
    after?.();
  }, [list, found, seen]);
}

/** As many previews as a device plays at once, in the grid as on the canvas. */
const most = () => (window.innerWidth >= 1024 ? 6 : window.innerWidth >= 768 ? 3 : 1);

/** Ends a video for good: its element and its decoder go, and the still shows again. */
function letGo(video: HTMLVideoElement) {
  video.pause();
  video.removeAttribute("src");
  video.load();
  video.remove();
}

/**
 * Those in view play, nearest the middle first, a video made for a panel as it first does.
 * Only the nearest are held, as on the canvas (docs/ARCHITECTURE.md, The canvas): as many
 * as may play and as many again, and one in view never goes back to its still.
 */
function usePlayback(
  list: RefObject<HTMLUListElement | null>,
  entries: readonly Entry[],
  playing: boolean,
  hidden: boolean,
  found: ReadonlySet<string>,
  refused: RefObject<() => void>,
) {
  /** When each panel's video last played. */
  const used = useRef(new WeakMap<Element, number>());
  useEffect(() => {
    const element = list.current;
    if (element && hidden) element.querySelectorAll("video").forEach(letGo);
  }, [list, hidden]);

  useEffect(() => {
    const element = list.current;
    if (!element || !playing) return;
    const inView = new Set<Element>();
    /** Enough of it in view to play. */
    const seen = new Set<Element>();

    const settle = () => {
      const boxes = [...element.querySelectorAll<HTMLElement>(".picture-box")];
      const distance = (box: Element) => {
        const { left, top, width, height } = box.getBoundingClientRect();
        return width ? Math.hypot(left + width / 2 - window.innerWidth / 2, top + height / 2 - window.innerHeight / 2) : Infinity;
      };
      const play = new Set<Element>(
        boxes
          .filter((box) => seen.has(box))
          .sort((a, b) => distance(a) - distance(b))
          .slice(0, most()),
      );
      for (const [i, box] of boxes.entries()) {
        let video = box.querySelector("video");
        if (!play.has(box)) {
          video?.pause();
          continue;
        }
        used.current.set(box, performance.now());
        if (!video) {
          const phone = window.innerWidth < 768;
          const preview = phone ? entries[i].mobile : entries[i].desktop;
          video = document.createElement("video");
          video.muted = video.defaultMuted = video.loop = video.playsInline = true;
          video.setAttribute("muted", "");
          video.setAttribute("playsinline", "");
          video.setAttribute("aria-hidden", "true");
          video.src = preview.video;
          // Unseen until it has a picture, so that the still stays until then.
          video.addEventListener("playing", (event) => (event.target as HTMLElement).setAttribute("data-moving", ""), { once: true });
          box.append(video);
        }
        video.play().catch((error: DOMException) => {
          if (error.name === "NotAllowedError") refused.current();
        });
      }
      const holding = boxes.flatMap((box, id) =>
        box.querySelector("video") ? [{ id, playing: play.has(box), inView: inView.has(box), distance: distance(box), used: used.current.get(box) ?? 0 }] : [],
      );
      const kept = toHold(holding, 2 * most());
      for (const { id } of holding) if (!kept.has(id)) letGo(boxes[id].querySelector("video")!);
    };

    const watch = new IntersectionObserver(
      (changes) => {
        for (const change of changes) {
          if (change.isIntersecting) inView.add(change.target);
          else inView.delete(change.target);
          if (change.intersectionRatio >= 0.35) seen.add(change.target);
          else seen.delete(change.target);
        }
        settle();
      },
      { threshold: [0, 0.35] },
    );
    // After the page has loaded, so that no video holds up the stills.
    const start = () => element.querySelectorAll(".picture-box").forEach((box) => watch.observe(box));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      watch.disconnect();
      element.querySelectorAll("video").forEach((video) => video.pause());
    };
  }, [list, entries, playing, found, refused]);
}
