"use client";

// What makes a frame live (docs/ARCHITECTURE.md, Data Flow): the settings of its address
// and of its parent's messages become custom properties on the root, the theme's motion
// starts, and its object waits for the visitor.

import { useEffect, type ReactNode } from "react";
import { resolve } from "../engine/resolve";
import { checkSettings, parseSettings } from "../engine/settings";
import type { Settings, Theme, Tokens } from "../engine/types";
import { modules, type LiveObject } from "../themes/modules";

/** The visitor's first movement, touch, scroll, or key press. */
const INPUTS = ["pointermove", "pointerdown", "touchstart", "scroll", "keydown"];
/** How long a loaded page is left quiet before its object's code is fetched. */
const QUIET = 4000;

function live(theme: Theme) {
  const root = document.documentElement;
  const gone = new AbortController();
  let tokens: Tokens;
  let object: LiveObject | undefined;
  let stopMotion: (() => void) | undefined;

  const apply = (settings: Settings) => {
    tokens = resolve(theme, settings);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--${name}`, value);
    root.dataset.scheme = tokens.scheme;
    object?.update(tokens);
  };
  apply(parseSettings(theme, new URLSearchParams(window.location.search)));
  delete root.dataset.pending; // frame-boot.js hid the default cut until this moment

  const { motion, object: load } = modules[theme.slug];
  void motion().then(({ start }) => {
    if (!gone.signal.aborted) stopMotion = start(document.body);
  });

  // The object's still is in place. The live one starts at the visitor's first input, which
  // fetches it if it is not here yet. Its library is large, and reading it holds the page:
  // so it is fetched once the page has loaded and been quiet a while, not as it settles.
  const stage = document.querySelector<HTMLElement>("[data-object]");
  if (stage) {
    let quiet = 0;
    const settle = () => void (quiet = window.setTimeout(load, QUIET));
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true, signal: gone.signal });
    const inputs = new AbortController();
    const wake = () => {
      inputs.abort();
      void load().then(({ mount }) => {
        if (!gone.signal.aborted) object = mount(stage, tokens);
      });
    };
    for (const type of INPUTS) window.addEventListener(type, wake, { passive: true, signal: inputs.signal });
    gone.signal.addEventListener("abort", () => {
      inputs.abort();
      window.clearTimeout(quiet);
    });
  }

  // Only the shell that holds this frame is heard, and what it says is parsed again.
  const parent = window.parent !== window ? window.parent : null;
  window.addEventListener(
    "message",
    (event) => {
      if (!parent || event.origin !== window.location.origin || event.source !== parent) return;
      const data: unknown = event.data;
      if (typeof data !== "object" || data === null || !("type" in data) || data.type !== "rupa:settings") return;
      apply(checkSettings(theme, "settings" in data ? data.settings : undefined));
    },
    { signal: gone.signal },
  );
  // Two frames on, the first paint with these settings is done.
  requestAnimationFrame(() => requestAnimationFrame(() => parent?.postMessage({ type: "rupa:ready" }, window.location.origin)));

  return () => {
    gone.abort();
    stopMotion?.();
    object?.dispose();
  };
}

export function Frame({ theme, children }: { theme: Theme; children: ReactNode }) {
  useEffect(() => live(theme), [theme]);
  return children;
}
