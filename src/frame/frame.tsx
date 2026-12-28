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
import { pressThrough } from "../press";
import { heldClock, type Clock } from "./clock";
import { holding } from "./holding";
import { startScene } from "./start-scene";
import { keepLearnt } from "./guide/heights";
import { go } from "./guide/way";

declare global {
  interface Window {
    /** Set before the page loads by whoever holds the clock. */
    rupaHeld?: boolean;
    rupaClock?: Clock;
  }
}

/** As long as a typeface is waited for; after that the theme is shown in what there is. */
const FACES_WAIT = 8000;
/** As long as a scene waits, once the words stand, to be told to start by the page that
    holds the frame: longer than any way in. */
const GO_WAITS = 4000;
/** A message that comes back sooner than this, in ms, waited for nothing. */
const PROMPT = 1.5;
/** As long as a page waits for its thread to be quiet before it says it is ready. */
const QUIET_WAITS = 8000;
/** Longer than any opening takes: where a theme's clock is moved on to, in seconds, when it is
    to stand as it does once it has opened. */
const OPENED = 8;
/** What the page has set off by itself and has an end, as a canvas fading in, is at its end. */
const finished = () =>
  document
    .getAnimations()
    .filter((animation) => animation.timeline === document.timeline && animation.effect?.getTiming().iterations !== Infinity && animation.playbackRate !== 0)
    .forEach((animation) => animation.finish());
/** The printable letters of ASCII, which any page here has: they need no looking for. */
const PLAIN = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => 32 + i));

/** Resolves once the typefaces these tokens name can be drawn, at the weights they are used. */
function fetched(tokens: Tokens) {
  // Each letter once: the page's data holds far more text than it shows, and matching all of
  // it to the faces' ranges held a phone's thread.
  const others = document.body.textContent?.replace(/[ -~\s]/g, "");
  const text = PLAIN + [...new Set(others)].join("");
  const faces = [
    ["display", "weight-display"],
    ["display", "weight-heading"],
    ["body", "weight-body"],
    ["body", "weight-strong"],
  ].map(([role, weight]) => document.fonts.load(`${tokens[weight]} 16px ${tokens[`font-${role}`].split(",")[0]}`, text));
  return Promise.race([Promise.all(faces).catch(() => {}), new Promise((done) => setTimeout(done, FACES_WAIT))]);
}

/** Resolves once the thread takes a message as soon as it is sent, four times running: what a
    theme sets up in small steps, as measuring a typeface letter by letter, is then done. */
const quiet = () =>
  new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel();
    const from = performance.now();
    let sent = 0;
    let calm = 0;
    const ask = () => {
      sent = performance.now();
      port2.postMessage(null);
    };
    port1.onmessage = () => {
      const now = performance.now();
      calm = now - sent < PROMPT ? calm + 1 : 0;
      if (calm < 4 && now - from < QUIET_WAITS) return void setTimeout(ask, 16);
      port1.close();
      done();
    };
    ask();
  });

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
  /** Come to from the gallery, the theme opens nothing: what arrives there is already whole. */
  const settled = new URLSearchParams(window.location.search).has("settled");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shell = window.parent !== window ? window.parent : null;
  const say = (message: FromFrame) => shell?.postMessage(message, window.location.origin);

  let tokens!: Tokens;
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

  /** How many looks have been asked for: only the last one is taken. */
  let asked = 0;
  const take = async (look: Look, spread: boolean) => {
    const turn = ++asked;
    const next = resolve(theme, look);
    const retyped = next["font-display"] !== tokens["font-display"] || next["font-body"] !== tokens["font-body"];
    // A typeface is fetched before it is named: nothing is set in a stand-in on the way.
    if (retyped) await fetched(next);
    if (turn !== asked || signal.aborted) return;
    const change = () => (retyped ? holding(() => write(look)) : write(look));
    if (spread && document.startViewTransition && !calm.matches && !document.hidden) {
      root.toggleAttribute("data-retyped", retyped); // how wide its front is (app/frame/layout.tsx)
      // A press inside the theme does not wait for the new look to have spread.
      pressThrough(document.startViewTransition(change));
    } else change();
  };

  /** The page that holds this frame has let it be seen: until then nothing moves, so that no opening is spent unseen. */
  let open = false;
  /** Runs what may run and rests what may not: paused, hidden, or held. The scene also rests out of view. */
  const settle = () => {
    const awake = open && !held && !paused && !document.hidden;
    if (awake) motion?.start();
    else motion?.stop();
    view?.rest(!open || held || paused);
  };

  // In a page that holds this frame the scene waits to be told: the page may be flown into
  // while it loads, and a scene builds in the same thread as that flight. And it is seen
  // later still, which is said apart.
  let clear = () => {};
  const cleared = new Promise<void>((done) => {
    clear = done;
    if (!shell || held) done();
  });
  const begin = () => {
    open = true;
    settle();
  };
  if (!shell || held) begin();

  const { motion: loadMotion, scene: loadScene } = modules[theme.slug];
  const moving = loadMotion().then(({ mount }) => {
    if (signal.aborted) return;
    motion = mount(document.body);
    if (settled) motion.seek(OPENED);
    settle();
  });

  // The still is in place; the scene follows by itself where the device can draw it. What
  // starts it is what every prompt with a scene carries.
  const container = document.querySelector<HTMLElement>("[data-scene]");
  if (measuring(window.location.hostname, window.location.search)) {
    // On a staging address the measuring page starts the scene itself; nothing else loads it.
    // A look without a scene is measured as its page stands, once its script has started.
    const rest = (still: boolean) => (still ? motion?.stop() : motion?.start());
    void Promise.all([import("../measure/run"), loadScene ? undefined : moving]).then(([{ measure }]) => measure(container, loadScene, { slug: theme.slug, files: `/files/${theme.slug}/`, signal, run: theme.run, rest }));
  } else if (container && loadScene) {
    view = startScene(container, () => cleared.then(loadScene), { files: `/files/${theme.slug}/`, onRate: (rate, step) => readout?.show(rate, step) });
    view.rest(!open || held);
  }
  const drawn = view?.ready.then((made: Scene | undefined) => {
    scene = made;
    if (!made) return;
    readout = meter(window.location.hostname);
    if (settled) {
      // Moved on, a scene stops to draw that moment: it goes on from there.
      made.seek(OPENED);
      view!.rest(!open || held || paused);
    }
  });

  // The words stand before the scene does: the page that holds the frame shows them then.
  const words = Promise.all([moving, fetched(tokens).then(() => document.fonts.ready)])
    .then(() => {
      if (!settled || signal.aborted) return;
      // Again, now that the typefaces are there: what is set in them stands finished.
      motion?.seek(OPENED);
      settle();
      finished();
    })
    .then(painted);
  void words.then(() => {
    if (signal.aborted) return;
    say({ type: "rupa:words" });
    window.setTimeout(clear, GO_WAITS);
  });

  void Promise.all([words, drawn])
    .then(() => (settled ? finished() : undefined))
    .then(() => (shell && !held ? quiet() : undefined))
    .then(painted)
    .then(() => (held ? arrived() : undefined))
    .then(() => {
      if (signal.aborted) return;
      if (held) window.rupaClock = heldClock(() => [motion, scene]);
      root.dataset.ready = "";
      say({ type: "rupa:ready" });
      // Now that the page has started: the true heights, for the way to a room.
      if (guide) keepLearnt(signal);
    });

  document.addEventListener("visibilitychange", settle, { signal });

  // --- The guide, where the theme has one: the dock goes to it, and marks its "Components"
  // while the guide fills the upper half of the window.
  const guide = document.getElementById("guide");
  if (guide) {
    // The last of what is told at once is how things stand, and a window of no height, as one is
    // while a melt is made ready, tells nothing.
    const watch = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1)!;
        if (last.rootBounds?.height !== 0) say({ type: "rupa:guide", shown: last.isIntersecting });
      },
      { rootMargin: "0px 0px -50% 0px" },
    );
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
      else if (message.type === "rupa:go") clear();
      else if (message.type === "rupa:open") begin();
      else if (message.type === "rupa:pause") {
        paused = message.paused;
        root.toggleAttribute("data-paused", paused);
        settle();
      } else void take(message.look, message.spread === true);
    },
    { signal },
  );
  // The history is one for this frame and the page that holds it, whose way back to the gallery
  // is one step of it: so a link within the theme takes its place without adding an entry. Heard
  // last, after whatever of the theme takes such a press for itself.
  if (shell)
    window.addEventListener(
      "click",
      (event) => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
        if (!link) return;
        event.preventDefault();
        window.location.replace(link.getAttribute("href")!);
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
