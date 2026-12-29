// The carrier (docs/ARCHITECTURE.md, Flight): a box of the shell's layout that outlives the
// change of route and holds the one frame there is, as large as the window. It is not React's:
// a frame moved in the document loads anew, so what holds it is made once and never moved.
import { readFromFrame, sentBy, type FromFrame, type ToFrame } from "../engine/messages";
import type { Page } from "../engine/pages";
import "./carrier.css";

/** A frame that has said nothing for this long is shown as it is: it is broken, or nearly. */
export const PATIENCE = 30_000;

export type Carrier = ReturnType<typeof createCarrier>;

export function createCarrier(host: HTMLElement) {
  type Held = {
    element: HTMLIFrameElement;
    slug: string;
    words: boolean;
    ready: boolean;
    /** The page it last said it was on its way to. */
    page?: Page;
    /** Its scene may be built, and it is seen: told as soon as it listens. */
    go: boolean;
    open: boolean;
  };
  let held: Held | null = null;
  /** The picture that covers the frame of an address opened directly, until it is whole. */
  let still: HTMLImageElement | null = null;
  let patience = 0;
  const heard = new Set<(message: FromFrame) => void>();

  function tell(message: ToFrame) {
    held?.element.contentWindow?.postMessage(message, window.location.origin);
  }

  /** Says what the frame may do, once it listens. Said twice, it is as once. */
  function ask() {
    if (!held?.words) return;
    if (held.go || held.open) tell({ type: "rupa:go" });
    if (held.open) tell({ type: "rupa:open" });
  }

  /** The frame is seen, with its words or as it is. */
  function uncover() {
    delete host.dataset.bare;
    host.dataset.up = "";
  }

  /** The still gives way to the page. */
  const unveil = () => still?.setAttribute("data-gone", "");

  function settle() {
    if (!host.dataset.state || !held) return;
    if (held.words) uncover();
    if (held.ready && host.dataset.state === "full") unveil();
  }

  function listener(event: MessageEvent) {
    // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
    if (event.origin !== window.location.origin) return;
    const data = sentBy(event, window.location.origin, held?.element.contentWindow ?? null);
    const message = data && readFromFrame(data);
    if (!held || !message) return;
    if (message.type === "rupa:words" || message.type === "rupa:ready") {
      const first = !held.words;
      held.words = true;
      if (message.type === "rupa:ready") held.ready = true;
      if (first) ask();
      settle();
    } else if (message.type === "rupa:moving") held.page = message.page;
    for (const hear of heard) hear(message);
  }
  window.addEventListener("message", listener);
  // A key pressed while the focus is still the shell's is a visitor's wish for the page.
  const key = (event: KeyboardEvent) => {
    if (held?.words && event.key !== "Escape" && !event.ctrlKey && !event.metaKey && !event.altKey) unveil();
  };
  window.addEventListener("keydown", key);

  /** The frame is thrown away, and with it everything it was shown with. */
  function drop() {
    window.clearTimeout(patience);
    held?.element.remove();
    held = null;
    still?.remove();
    still = null;
    delete host.dataset.state;
    delete host.dataset.bare;
    delete host.dataset.up;
    host.style.removeProperty("background-color");
  }

  /** Seen: under the dark, or as the window's page. */
  function show(state: "under" | "full") {
    host.dataset.state = state;
    if (!held?.words) host.dataset.bare = "";
  }

  return {
    get slug() {
      return held?.slug ?? null;
    },
    get title() {
      return held?.element.title ?? "";
    },
    get frame() {
      return held?.element ?? null;
    },
    /** Whether the frame has drawn its page whole. */
    get ready() {
      return !!held?.ready;
    },

    /** The frame of a theme, made anew unless the one held is of it. Unseen until it is shown. */
    load(slug: string, source: string, title: string) {
      if (held?.slug === slug) return;
      drop();
      const element = document.createElement("iframe");
      // Set before it is put in the page: a frame that is given an address later adds a step
      // to the history, which would be the way back's.
      element.src = source;
      element.title = title;
      held = { element, slug, words: false, ready: false, go: false, open: false };
      host.append(element);
    },

    tell,

    /** Hears what the frame says, and then what it had said already. */
    listen(hear: (message: FromFrame) => void) {
      heard.add(hear);
      queueMicrotask(() => {
        if (!heard.has(hear) || !held) return;
        if (held.words) hear({ type: held.ready ? "rupa:ready" : "rupa:words" });
        if (held.page) hear({ type: "rupa:moving", page: held.page });
      });
      return () => void heard.delete(hear);
    },

    /** Under the dark: there in the window, so that it is drawn, and built from now. It does
        not yet open. Its `ground` covers the gallery, whatever the frame still has to draw. */
    under(ground: string) {
      if (!held) return;
      held.go = true;
      host.style.backgroundColor = ground;
      show("under");
      ask();
      settle();
    },

    /**
     * In the window, seen, and opening: as the dark lifts, or an address opened directly. Unseen
     * until its words, and under a `picture` until it is whole where there is one.
     */
    stand(picture?: string) {
      if (!held) return;
      held.open = true;
      show("full");
      if (picture && !held.ready && !still) still = host.appendChild(Object.assign(new Image(), { className: "carrier-still", src: picture, alt: "" }));
      window.clearTimeout(patience);
      patience = window.setTimeout(() => {
        uncover();
        unveil();
      }, PATIENCE);
      ask();
      settle();
    },

    drop,
    dispose() {
      drop();
      window.removeEventListener("message", listener);
      window.removeEventListener("keydown", key);
    },
  };
}
