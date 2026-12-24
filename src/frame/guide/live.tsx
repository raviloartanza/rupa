"use client";

// What makes a guide live, whatever its theme: the figures follow the tokens in force, the
// list of contents marks the place, and "Play again" plays a motion on the large example.
import { useEffect } from "react";
import { curve } from "./curve";
import { shown } from "./figures";
import type { Act } from "./types";

function live(guide: HTMLElement) {
  const gone = new AbortController(), { signal } = gone;
  const root = document.documentElement;

  // --- Figures. A look is written to the root's style, and so is the light's level: only what
  // changed is written again.
  const figures = [...guide.querySelectorAll<HTMLElement>("[data-token]")];
  const curves = [...guide.querySelectorAll<SVGPathElement>("[data-curve]")];
  let asked = 0;
  const read = () => {
    asked = 0;
    const style = getComputedStyle(root);
    const values = new Map<string, string>();
    const of = (name: string) => values.get(name) ?? (values.set(name, style.getPropertyValue(`--${name}`)), values.get(name)!);
    for (const figure of figures) {
      const token = figure.dataset.token!, value = shown(token, of(token));
      if (value && figure.textContent !== value) figure.textContent = value;
    }
    for (const path of curves) path.setAttribute("d", curve(of(path.dataset.curve!)));
  };
  const looks = new MutationObserver(() => (asked ||= requestAnimationFrame(read)));
  looks.observe(root, { attributes: true, attributeFilter: ["style"] });
  read();

  // --- The place: the last room whose head has passed the upper part of the window.
  const list = guide.querySelector<HTMLElement>(".guide-contents")!;
  const links = new Map([...list.querySelectorAll("a")].map((link) => [link.hash.slice(1), link]));
  const places = [...guide.querySelectorAll<HTMLElement>(".found, .room")];
  const seen = new Set<Element>();
  let current: HTMLAnchorElement | undefined;
  const mark = () => {
    const link = links.get(places.find((place) => seen.has(place))?.id ?? "");
    if (!link || link === current) return;
    current?.removeAttribute("aria-current");
    (current = link).setAttribute("aria-current", "location");
    // The list moves itself, and only itself, to keep the marked place in sight.
    const box = list.getBoundingClientRect(), at = link.getBoundingClientRect();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({
      left: at.left - box.left - (box.width - at.width) / 2,
      top: at.top - box.top - (box.height - at.height) / 2,
      behavior: calm ? "instant" : "smooth",
    });
  };
  // A band across the window, a fifth of the way down.
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) seen.add(target);
      else seen.delete(target);
      mark();
    },
    { rootMargin: "-20% 0px -75% 0px" },
  );
  for (const place of places) watch.observe(place);

  // --- Jumps. A smooth one aims at where its room was when it set off, and rooms drawn on the
  // way move it: a jump into the guide is made at once. The rest of the page keeps the theme's
  // own scrolling. The browser scrolls to the link's target once the next frame is laid out,
  // so the theme's scrolling is given back a frame after that.
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target as Element).closest('a[href^="#guide"]')) return;
      root.style.scrollBehavior = "auto";
      requestAnimationFrame(() => requestAnimationFrame(() => root.style.removeProperty("scroll-behavior")));
    },
    { signal },
  );

  // An address that names a room: the browser set off for it by the same estimates. Once the
  // type is in, go there, and again when the rooms then in sight have their true height.
  const named = location.hash.startsWith("#guide") && document.getElementById(location.hash.slice(1));
  if (named) {
    const go = () => signal.aborted || named.scrollIntoView({ behavior: "instant" });
    void document.fonts.ready.then(() => {
      go();
      requestAnimationFrame(() => requestAnimationFrame(go));
    });
  }

  // --- "Play again": the acts of one button, on its own stage; a second press starts over.
  const playing = new Map<Element, number[]>();
  const act = (stage: Element, what: Act) => {
    for (const element of what.on ? stage.querySelectorAll<HTMLElement>(what.on) : [stage as HTMLElement]) {
      if ("state" in what) {
        if (what.state) element.setAttribute("data-state", what.state);
        else element.removeAttribute("data-state");
      } else if ("press" in what) element.click();
      else if ("attr" in what) {
        const [name, value] = what.attr;
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      } else if (element instanceof HTMLInputElement) {
        element.value = what.value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  };
  guide.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-replay]");
      if (!button) return;
      const room = button.closest(".room, .found")!;
      const stage = room.querySelector("[data-stage]")!;
      playing.get(stage)?.forEach(clearTimeout);
      playing.set(
        stage,
        (JSON.parse(button.dataset.replay!) as Act[]).map((what) => window.setTimeout(() => act(stage, what), what.at)),
      );
    },
    { signal },
  );

  return () => {
    gone.abort();
    looks.disconnect();
    watch.disconnect();
    cancelAnimationFrame(asked);
    for (const timers of playing.values()) timers.forEach(clearTimeout);
  };
}

export function Live() {
  useEffect(() => live(document.getElementById("guide")!), []);
  return null;
}
