"use client";

// What makes a frame live (docs/ARCHITECTURE.md, Data Flow): the look of its address and of
// its parent's messages becomes custom properties on the root; the theme's motion starts;
// its still is followed by its scene, which rests when it cannot be seen. A frame knows
// nothing of the shell: it only takes its messages and answers them.

import { useEffect, type ReactNode } from "react";
import { parseLook } from "../engine/look";
import { readToFrame, sentBy, type FromFrame } from "../engine/messages";
import { resolve } from "../engine/resolve";
import type { Look, Theme, Tokens } from "../engine/types";
import { modules, type Moving, type Scene } from "../themes/modules";
import { measuring, meter } from "../meter";
import { heldClock, type Clock } from "./clock";
import { startScene } from "./start-scene";
import { go } from "./guide/way";

declare global {
  interface Window {
    /** Set before the page loads by whoever holds the clock. */
    rupaHeld?: boolean;
    rupaClock?: Clock;
  }
}

/** Two frames on, what was drawn is on the screen. */
const painted = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** What the way in set off and has an end: held at its start, it would be in every first picture. */
const arrived = () =>
  Promise.all(
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running" && animation.timeline === document.timeline && animation.effect?.getTiming().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => {})),
  );

function live(theme: Theme) {
  const root = document.documentElement;
  const gone = new AbortController();
  const signal = gone.signal;
  const held = window.rupaHeld === true;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shell = window.parent !== window ? window.parent : null;
  const say = (message: FromFrame) => shell?.postMessage(message, window.location.origin);

  let tokens: Tokens;
  let motion: Moving | undefined;
  let scene: Scene | undefined;
  let view: ReturnType<typeof startScene> | undefined;
  let readout: ReturnType<typeof meter>;
  let paused = false;

  const write = (look: Look) => {
    tokens = resolve(theme, look);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--${name}`, value);
    root.dataset.scheme = tokens.scheme;
    view?.update();
  };
  write(parseLook(theme, new URLSearchParams(window.location.search)));
  delete root.dataset.pending; // frame-boot.js hid the default look until this moment

  /** Runs what may run and rests what may not: paused, hidden, or held. The scene also rests out of view. */
  const settle = () => {
    const awake = !held && !paused && !document.hidden;
    if (awake) motion?.start();
    else motion?.stop();
    view?.rest(held || paused);
  };

  const { motion: loadMotion, scene: loadScene } = modules[theme.slug];
  const moving = loadMotion().then(({ mount }) => {
    if (signal.aborted) return;
    motion = mount(document.body);
    settle();
  });

  // The still is in place; the scene follows by itself where the device can draw it. What
  // starts it is what every prompt with a scene carries.
  const container = document.querySelector<HTMLElement>("[data-scene]");
  if (measuring(window.location.hostname, window.location.search)) {
    // On a staging address the measuring page starts the scene itself; nothing else loads it.
    void import("../measure/run").then(({ measure }) => measure(container, loadScene, { slug: theme.slug, files: `/files/${theme.slug}/`, signal }));
  } else if (container && loadScene) {
    view = startScene(container, loadScene, { files: `/files/${theme.slug}/`, onRate: (rate, step) => readout?.show(rate, step) });
    view.rest(held);
  }
  const drawn = view?.ready.then((made: Scene | undefined) => {
    scene = made;
    if (made) readout = meter(window.location.hostname);
  });

  void Promise.all([moving, drawn, document.fonts.ready])
    .then(painted)
    .then(() => (held ? arrived() : undefined))
    .then(() => {
      if (signal.aborted) return;
      if (held) window.rupaClock = heldClock(() => [motion, scene]);
      root.dataset.ready = "";
      say({ type: "rupa:ready" });
    });

  document.addEventListener("visibilitychange", settle, { signal });

  // --- The guide, where the theme has one: the dock goes to it, and marks its "Components"
  // while the guide fills the upper half of the window.
  const guide = document.getElementById("guide");
  if (guide) {
    const watch = new IntersectionObserver(([entry]) => say({ type: "rupa:guide", shown: entry.isIntersecting }), { rootMargin: "0px 0px -50% 0px" });
    watch.observe(guide);
    signal.addEventListener("abort", () => watch.disconnect());
  }
  const toGuide = () => {
    if (guide) go(guide);
    // Where an anchor would leave the keyboard: at the guide, not at the top of the theme.
    guide?.focus({ preventScroll: true });
  };

  // --- Only the page that holds this frame is heard, and what it says is parsed again.
  window.addEventListener(
    "message",
    (event) => {
      // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
      if (event.origin !== window.location.origin) return;
      const data = sentBy(event, window.location.origin, shell);
      const message = data && readToFrame(theme, data);
      if (!message) return;
      if (message.type === "rupa:guide") toGuide();
      else if (message.type === "rupa:pause") {
        paused = message.paused;
        root.toggleAttribute("data-paused", paused);
        settle();
      } else if (message.spread && document.startViewTransition && !calm.matches && !document.hidden) {
        document.startViewTransition(() => write(message.look));
      } else {
        write(message.look);
      }
    },
    { signal },
  );
  // Keys the theme's page answers are passed on, unless the theme is using them.
  window.addEventListener(
    "keydown",
    (event) => {
      const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]");
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || typing) return;
      if (event.key === "h" || event.key === "H") say({ type: "rupa:key", key: "h" });
      // A dialog over the page takes Escape itself. One that stands in a page, as in a guide, does not.
      else if (event.key === "Escape" && !document.querySelector("dialog:modal")) say({ type: "rupa:key", key: "Escape" });
    },
    { signal },
  );

  return () => {
    gone.abort();
    motion?.dispose();
    view?.dispose();
    readout?.remove();
    delete window.rupaClock;
    delete root.dataset.ready;
  };
}

export function Frame({ theme, children }: { theme: Theme; children: ReactNode }) {
  useEffect(() => live(theme), [theme]);
  return children;
}
