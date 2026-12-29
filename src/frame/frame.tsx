"use client";

// What makes a frame live (docs/ARCHITECTURE.md, Data Flow): the look of its address and of
// its parent's messages becomes custom properties on the root; the theme's motion starts;
// its still is followed by its scene, which rests when it cannot be seen. A frame holds all
// the pages of its theme, one of them in view; another is built unseen and then brought in
// (pager.ts). A frame knows nothing of the shell: it only takes its messages and answers them.

import { createElement, useEffect, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { parseLook } from "../engine/look";
import { readToFrame, sentBy, type FromFrame } from "../engine/messages";
import { intoGuide, readPage, themeAddress, type Page } from "../engine/pages";
import { resolve } from "../engine/resolve";
import type { Look, Theme, Tokens } from "../engine/types";
import { modules, type Moving, type Scene } from "../themes/modules";
import { measuring, meter, traceFrames, tracing } from "../meter";
import { pressThrough } from "../press";
import { heldClock, type Clock } from "./clock";
import { holding } from "./holding";
import { startScene } from "./start-scene";
import { keepLearnt } from "./guide/heights";
import { movePages } from "./movement";
import { createPager } from "./pager";

declare global {
  interface Window {
    /** Set before the page loads by whoever holds the clock. */
    rupaHeld?: boolean;
    rupaClock?: Clock;
  }
}

/** As long as a typeface is waited for; after that the theme is shown in what there is. */
const FACES_WAIT = 8000;
/** As long as a framed page waits, once its words stand, to hear from the page that frames
    it; Rupa's shell answers at once. */
const GO_WAITS = 4000;
/** A message that comes back sooner than this, in ms, waited for nothing. */
const PROMPT = 1.5;
/** As long as a page waits for its thread to be quiet before it says it is ready. */
const QUIET_WAITS = 8000;
/** A scene's opening is over by this time of its clock, in seconds. */
const ARRIVED = 3;
/** A page's scene is waited for this long before the page is brought in without it. */
const SCENE_WAITS = 8000;
/** How long after a page came into view its moving is not taken for the visitor's. */
const ARRIVING = 400;
/** The page was used: told at most this often. */
const USED = 500;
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
const arrivedAll = () =>
  Promise.all(
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running" && animation.timeline === document.timeline && animation.effect?.getTiming().iterations !== Infinity)
      .map((animation) => animation.finished.catch(() => {})),
  );

/** A page of the theme as this frame holds it: its element, and what runs in it while there is. */
type Part = { element: HTMLElement; root?: Root; motion?: Moving; view?: ReturnType<typeof startScene>; scene?: Scene };

function live(theme: Theme, entry: Page, has: Page[]) {
  const root = document.documentElement;
  const gone = new AbortController();
  const signal = gone.signal;
  const held = window.rupaHeld === true;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shell = window.parent !== window ? window.parent : null;
  const say = (message: FromFrame) => shell?.postMessage(message, window.location.origin);
  const { motion: loadMotion, scene: loadScene, pages: loaders } = modules[theme.slug];

  const parts = new Map<Page, Part>(has.map((page) => [page, { element: document.querySelector<HTMLElement>(`[data-page="${page}"]`)! }]));
  const part = (page: Page) => parts.get(page)!;
  /** The page in view. */
  let shown = entry;
  /** How far down each page was left. */
  const left = new Map<Page, number>();
  let arrived = 0;

  let tokens!: Tokens;
  let readout: ReturnType<typeof meter>;
  let paused = false;

  const write = (look: Look) => {
    tokens = resolve(theme, look);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--${name}`, value);
    root.dataset.scheme = tokens.scheme;
    for (const { view } of parts.values()) view?.update();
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
  /** Runs what may run and rests what may not: paused, hidden, held, or not in view. A scene also rests out of sight. */
  const settle = () => {
    const awake = open && !held && !paused && !document.hidden;
    for (const [page, { motion, view }] of parts) {
      if (awake && page === shown) motion?.start();
      else motion?.stop();
      view?.rest(!open || held || paused || page !== shown);
    }
  };

  // In a page that holds this frame the scene waits to be told: the camera may be on its way
  // to it while it loads, and a scene builds in the same thread as that movement. And it is
  // seen later still, which is said apart.
  let told = false;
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

  const moveIn = async (page: Page) => {
    const it = part(page);
    if (it.motion) return;
    const { mount } = await loadMotion();
    if (signal.aborted || it.motion) return;
    it.motion = mount(it.element);
    settle();
  };

  /** The still is in place; the scene follows by itself where the device can draw it. What
      starts it is what every prompt with a scene carries. */
  const raise = (page: Page, onRate?: (rate: number, step: number) => void) => {
    const it = part(page);
    const container = it.element.querySelector<HTMLElement>("[data-scene]");
    if (!container || !loadScene) return;
    it.view ??= startScene(container, () => cleared.then(loadScene), { files: `/files/${theme.slug}/`, onRate });
    it.view.rest(!open || held || paused || page !== shown);
    return it.view.ready.then((made: Scene | undefined) => void (it.scene = made));
  };
  const lower = (page: Page) => {
    const it = part(page);
    it.view?.dispose();
    it.view = it.scene = undefined;
  };

  /** A page fetched apart is drawn into its element, which the server left empty. */
  const fill = async (page: Page) => {
    const it = part(page);
    if (it.element.childElementCount || page === "docs") return;
    const View = await loaders![page]!();
    if (signal.aborted) return;
    it.root = createRoot(it.element);
    flushSync(() => it.root!.render(createElement(View)));
  };

  /** Asks for the heights of what a page newly in view skips. */
  let learnt: (() => void) | undefined;

  /** A page is put in view, where it was left. */
  const swap = (page: Page) => {
    if (page === shown) return;
    left.set(shown, window.scrollY);
    shown = page;
    for (const [name, { element }] of parts) {
      element.hidden = name !== page;
      delete element.dataset.unseen;
    }
    window.scrollTo({ top: left.get(page) ?? 0, behavior: "instant" });
    arrived = performance.now();
    settle();
    learnt?.();
    // Paused, a page's arrival cannot run: it comes as it stands once it has arrived.
    if (paused) {
      const { element, scene } = part(page);
      for (const animation of element.getAnimations({ subtree: true })) if (animation.effect?.getTiming().iterations !== Infinity) animation.finish();
      scene?.seek(ARRIVED);
    }
  };

  const pager = createPager(entry, has, {
    async prepare(page) {
      await fill(page);
      const { element } = part(page);
      // Laid out as it will be and seen by no one (app/frame/layout.tsx).
      element.dataset.unseen = "";
      element.hidden = false;
      element.scrollTop = left.get(page) ?? 0;
      await moveIn(page);
      // A scene that never comes does not hold the visitor on the page before: its still stands.
      await Promise.race([raise(page), new Promise((done) => setTimeout(done, SCENE_WAITS))]);
      await document.fonts.ready;
      await painted();
    },
    release(page) {
      const { element } = part(page);
      element.hidden = true;
      delete element.dataset.unseen;
      lower(page);
    },
    move: (from, to) => {
      const way = movePages(from, to, swap);
      // Asked on a staging address: what the way cost, to be read on the device itself.
      if (tracing(window.location.hostname, window.location.search)) traceFrames(`${from} to ${to}`, way.done);
      return way;
    },
    left: lower,
    failed: (page) => window.location.replace(`${themeAddress(theme.slug, page).replace("/themes/", "/frame/")}${window.location.search}`),
    say: (page) => say({ type: "rupa:moving", page }),
  });


  const first = part(entry);
  const moving = moveIn(entry);

  const container = first.element.querySelector<HTMLElement>("[data-scene]");
  let drawn: Promise<void> | undefined;
  if (measuring(window.location.hostname, window.location.search)) {
    // On a staging address the measuring page starts the scene itself; nothing else loads it.
    // A look without a scene is measured as its page stands, once its script has started.
    const rest = (still: boolean) => (still ? first.motion?.stop() : first.motion?.start());
    void Promise.all([import("../measure/run"), loadScene ? undefined : moving]).then(([{ measure }]) => measure(container, loadScene, { slug: theme.slug, files: `/files/${theme.slug}/`, signal, run: entry === "dashboard" ? theme.dashboardRun : theme.run, rest }));
  } else {
    drawn = raise(entry, (rate, step) => readout?.show(rate, step))?.then(() => void (first.scene && (readout = meter(window.location.hostname))));
  }

  // The words stand before the scene does: the page that holds the frame shows them then.
  const words = Promise.all([moving, fetched(tokens).then(() => document.fonts.ready)]).then(painted);
  void words.then(() => {
    if (signal.aborted) return;
    say({ type: "rupa:words" });
    // A page that frames this one and says nothing, as another than the shell would, is not
    // waited for. The shell says at once that the scene may build, and later that it is seen.
    window.setTimeout(() => !told && (clear(), begin()), GO_WAITS);
  });

  void Promise.all([words, drawn])
    .then(() => (shell && !held ? quiet() : undefined))
    .then(painted)
    .then(() => (held ? arrivedAll() : undefined))
    .then(() => {
      if (signal.aborted) return;
      if (held) window.rupaClock = heldClock(() => [first.motion, first.scene]);
      root.dataset.ready = "";
      say({ type: "rupa:ready" });
      // Now that the page has started: the true heights, for the way to a room, and the code of
      // the pages that are fetched apart.
      if (has.includes("docs")) learnt = keepLearnt(signal);
      for (const page of has) if (page !== "docs" && !part(page).element.childElementCount) void loaders?.[page]?.().catch(() => {});
    });

  document.addEventListener("visibilitychange", settle, { signal });

  // A link into the guide, from before it had a page of its own, leads there.
  if (entry !== "docs" && intoGuide(window.location.hash) && has.includes("docs")) pager.ask("docs");

  // --- Only the page that holds this frame is heard, and what it says is parsed again.
  window.addEventListener(
    "message",
    (event) => {
      // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
      if (event.origin !== window.location.origin) return;
      const data = sentBy(event, window.location.origin, shell);
      const message = data && readToFrame(theme, data);
      if (!message) return;
      if (message.type === "rupa:page") pager.ask(message.page);
      else if (message.type === "rupa:go") {
        told = true;
        clear();
      }
      else if (message.type === "rupa:open") begin();
      else if (message.type === "rupa:pause") {
        paused = message.paused;
        root.toggleAttribute("data-paused", paused);
        settle();
      } else void take(message.look, message.spread === true);
    },
    { signal },
  );
  // Something in a page that leads to another page of the theme, as its last words may.
  window.addEventListener(
    "click",
    (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-to-page]");
      const page = link && readPage(link.dataset.toPage, has);
      if (!page) return;
      event.preventDefault();
      if (shell) say({ type: "rupa:ask", page });
      else pager.ask(page);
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
  // The page was scrolled or pressed: the dock of a phone draws together then.
  let used = -USED;
  const use = () => {
    const now = performance.now();
    if (now - used < USED || now - arrived < ARRIVING) return;
    used = now;
    say({ type: "rupa:used" });
  };
  for (const type of ["pointerdown", "wheel", "scroll"] as const) window.addEventListener(type, use, { signal, passive: true, capture: true });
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
    for (const [page, { motion, root: made }] of parts) {
      motion?.dispose();
      lower(page);
      // Not while React is at work on the frame's own tree.
      if (made) queueMicrotask(() => made.unmount());
    }
    readout?.remove();
    delete window.rupaClock;
    delete root.dataset.ready;
  };
}

/** `pages`: the theme's pages, each in an element of its own with `data-page`; `entry`: the one in view at first. */
export function Frame({ theme, entry, pages, children }: { theme: Theme; entry: Page; pages: string; children: ReactNode }) {
  useEffect(() => live(theme, entry, pages.split(" ") as Page[]), [theme, entry, pages]);
  return children;
}
