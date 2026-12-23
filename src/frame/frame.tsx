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
import { createJudge } from "../frame-rate";
import { meter } from "../meter";
import { thisDevice } from "./capability";
import { heldClock, type Clock } from "./clock";

declare global {
  interface Window {
    /** Set before the page loads by whoever holds the clock. */
    rupaHeld?: boolean;
    rupaClock?: Clock;
  }
}

/** The page has loaded and is quiet: the moment to fetch the scene. */
const settled = () =>
  new Promise<void>((done) => {
    const quiet = () => (window.requestIdleCallback ? window.requestIdleCallback(() => done(), { timeout: 1500 }) : window.setTimeout(done, 200));
    if (document.readyState === "complete") quiet();
    else window.addEventListener("load", quiet, { once: true });
  });

/** Two frames on, what was drawn is on the screen. */
const painted = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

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
  let judge: ReturnType<typeof createJudge> | undefined;
  let readout: ReturnType<typeof meter>;
  let paused = false;
  let seen = true;

  const write = (look: Look) => {
    tokens = resolve(theme, look);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--${name}`, value);
    root.dataset.scheme = tokens.scheme;
    scene?.update(tokens);
  };
  write(parseLook(theme, new URLSearchParams(window.location.search)));
  delete root.dataset.pending; // frame-boot.js hid the default look until this moment

  // --- The judge of frame rate, while the scene runs.
  let watching = 0;
  let last: number | undefined;
  let warming = 0;
  const tick = (now: number) => {
    if (last !== undefined) {
      // The first second of a start is the scene settling in, not the device's measure.
      if (warming < 1000) warming += now - last;
      else judge?.frame(now - last);
    }
    last = now;
    watching = requestAnimationFrame(tick);
  };
  const unwatch = () => {
    cancelAnimationFrame(watching);
    watching = warming = 0;
    last = undefined;
    judge?.rest();
  };

  /** Runs what may run and rests what may not: paused, hidden, out of view, or held. */
  const settle = () => {
    const awake = !held && !paused && !document.hidden;
    if (awake) motion?.start();
    else motion?.stop();
    if (awake && seen && scene) {
      scene.start();
      if (!watching && !calm.matches) watching = requestAnimationFrame(tick);
    } else {
      scene?.stop();
      unwatch();
    }
  };

  const { motion: loadMotion, scene: loadScene } = modules[theme.slug];
  const moving = loadMotion().then(({ mount }) => {
    if (signal.aborted) return;
    motion = mount(document.body);
    settle();
  });

  // The still is in place; the scene follows by itself where the device can draw it.
  const container = document.querySelector<HTMLElement>("[data-scene]");
  const raise = async () => {
    if (!container || !loadScene || !thisDevice()) return;
    await settled();
    const { mount } = await loadScene();
    if (signal.aborted) return;
    const made = await mount(container, tokens, { files: `/files/${theme.slug}/` });
    if (signal.aborted) return made.dispose();
    scene = made;
    scene.update(tokens); // the look may have changed while it was on its way
    const steps = scene.steps ?? [];
    let taken = 0;
    readout = meter(window.location.hostname);
    judge = createJudge({
      steps: steps.length,
      onStep: (step) => steps[(taken = step) - 1](),
      onRate: (rate) => readout?.show(rate, taken),
    });
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      settle();
    });
    view.observe(container);
    signal.addEventListener("abort", () => view.disconnect());
    settle();
  };
  // A scene that fails leaves the still standing, and says why where a developer looks.
  const drawn = raise().catch((error: unknown) => console.error(error));

  void Promise.all([moving, drawn, document.fonts.ready])
    .then(painted)
    .then(() => {
      if (signal.aborted) return;
      if (held) window.rupaClock = heldClock(() => [motion, scene]);
      root.dataset.ready = "";
      say({ type: "rupa:ready" });
    });

  document.addEventListener("visibilitychange", settle, { signal });

  // --- Only the page that holds this frame is heard, and what it says is parsed again.
  window.addEventListener(
    "message",
    (event) => {
      // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
      if (event.origin !== window.location.origin) return;
      const data = sentBy(event, window.location.origin, shell);
      const message = data && readToFrame(theme, data);
      if (!message) return;
      if (message.type === "rupa:pause") {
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
      else if (event.key === "Escape" && !document.querySelector("dialog[open]")) say({ type: "rupa:key", key: "Escape" });
    },
    { signal },
  );

  return () => {
    gone.abort();
    unwatch();
    motion?.dispose();
    scene?.dispose();
    readout?.remove();
    delete window.rupaClock;
    delete root.dataset.ready;
  };
}

export function Frame({ theme, children }: { theme: Theme; children: ReactNode }) {
  useEffect(() => live(theme), [theme]);
  return children;
}
