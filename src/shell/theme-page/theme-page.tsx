"use client";

// The page of one theme (PRD, FR-12 to FR-22): the theme filling the window in its frame,
// and the dock over it. The look is read from the address, else from this browser's storage,
// and written back to both; the frame is told of each change by message and never loaded
// again (docs/ARCHITECTURE.md, Data Flow).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { designDocument } from "../../engine/document";
import { defaultLook } from "../../engine/look";
import { readFromFrame, sentBy, type ToFrame } from "../../engine/messages";
import { paletteById } from "../../engine/palette";
import { prompt } from "../../engine/prompt";
import { fillOf, pairById, resolve } from "../../engine/resolve";
import type { Look, Pattern, Theme } from "../../engine/types";
import type { Previews } from "../../themes";
import { savesData } from "../../canvas/support";
import { growDialog, shrinkDialog } from "../../motion/morph";
import { pressThrough } from "../../press";
import { DURATION } from "../../motion/names";
import { runWidth } from "../../motion/slide";
import { Swap } from "../give";
import { useRoom } from "../room";
import { useClient } from "../use-client";
import { Dock, type Copying, type View } from "./dock";
import { arrived, cross, reachedByPress, reachedFromInside, spendPress } from "./handoff";
import { pressedKey } from "../gallery/by-keys";
import { addressOf, groundKey, initialLook, lookKey, stored } from "./look";
import { useMedia } from "./use-media";
import "./theme-page.css";

/** What stands for "not read yet": the server knows neither address nor storage. */
const SERVER = "server";
/** A frame that has said nothing for this long is shown as it is: it is broken, or nearly. A
    theme that is slow to draw is waited for, its ground standing over it (DESIGN.md, Into
    the theme). */
const PATIENCE = 30_000;
/** How long the cover takes to give way, and how long a message stays. */
const [GIVES_WAY, STAYS] = [DURATION.small * 1000, 4000];
/** A change that follows the last one this soon is written to the address once the changes
    stop: Safari refuses a hundred writes within a few seconds. */
const QUIET = 250;

const kept = (slug: string) => {
  try {
    return window.localStorage.getItem(lookKey(slug));
  } catch {
    return null; // a browser that refuses storage still works; it just forgets
  }
};

/** What was said keeps its words as it fades. */
type Note = { text: string; error?: boolean; times: number; shown: boolean };

export function ThemePage({ theme, previews, guide }: { theme: Theme; previews: Previews; guide?: boolean }) {
  const router = useRouter();
  const room = useRoom();
  const read = useClient<string>(() => `${window.location.search}\n${kept(theme.slug) ?? ""}`, SERVER);
  // The page is built without knowing either, so its dock comes with it in the default look.
  const [served] = useState(() => read === SERVER);
  const [look, setLook] = useState<Look>();
  // Both are read once: from then on the page holds the look and writes it back to them.
  if (!look && read !== SERVER) {
    const [search, storage] = read.split("\n");
    setLook(initialLook(theme, search, storage || null));
  }
  const tokens = look && resolve(theme, look);
  const ground = tokens && fillOf(theme, tokens);
  const isDefault = !!look && stored(theme, look) === null;

  const phone = useMedia("(max-width: 599px)");
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  /** The cover is then the still: no video is fetched that was not asked for (PRD, FR-02). */
  const saving = useClient<string>(() => (savesData() ? "saves" : ""), "");
  const [chosenView, setChosenView] = useState<View>("desktop");
  const [shownView, setShownView] = useState<View>("desktop");
  const [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState(false);
  const [source, setSource] = useState<string>();
  /** The frame shows its words; the cover may give way. */
  const [up, setUp] = useState(false);
  /** The frame has its words, and waits to be told to build its scene. */
  const [worded, setWorded] = useState(false);
  const [atGuide, setAtGuide] = useState(false);
  const [covered, setCovered] = useState(true);
  // Come to from inside the gallery by no press of the visitor's, as by the browser's way
  // forward: nothing flies or grows into the page, so it fades in over what stands.
  const [arrives] = useState(() => reachedFromInside() && !reachedByPress());
  useEffect(spendPress, []);
  const [copying, setCopying] = useState<Copying>({ state: "ready", times: 0 });
  const [note, setNote] = useState<Note>();
  const [spoken, setSpoken] = useState("");
  /** What is given to copy by hand. A new one each time, so that the sheet opens again. */
  const [byHand, setByHand] = useState<{ text: string }>();
  const [pattern, setPattern] = useState<Pattern>();

  const frame = useRef<HTMLIFrameElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const fetching = useRef<Promise<Pattern>>(undefined);
  /** The next look comes in from the dock upward, rather than at once. */
  const spread = useRef(false);
  /** When the look last changed, and the write of the address that waits. */
  const address = useRef({ changed: -QUIET, later: 0 });

  // The frame is given the look of the first reading; later ones reach it by message.
  if (look && source === undefined) {
    const params = stored(theme, look);
    setSource(`/frame/${theme.slug}${params ? `?${params}` : ""}`);
  }

  const tell = useCallback((message: ToFrame) => frame.current?.contentWindow?.postMessage(message, window.location.origin), []);

  /** Keeps a look: in storage, and in the address without a history entry. */
  const keep = useCallback(
    (next: Look) => {
      setLook(next);
      try {
        const value = stored(theme, next);
        if (value) {
          window.localStorage.setItem(lookKey(theme.slug), value);
          window.localStorage.setItem(groundKey(theme.slug), fillOf(theme, resolve(theme, next)));
        } else {
          window.localStorage.removeItem(lookKey(theme.slug));
          window.localStorage.removeItem(groundKey(theme.slug));
        }
      } catch {
        // Refused storage: the address still holds the look.
      }
      // A drag changes the look many times a second; one change by itself is written at once.
      const write = () => window.history.replaceState(null, "", addressOf(theme, next));
      const now = performance.now();
      const soon = now - address.current.changed < QUIET;
      address.current.changed = now;
      window.clearTimeout(address.current.later);
      if (soon) address.current.later = window.setTimeout(write, QUIET);
      else write();
    },
    [theme],
  );
  // A write that waits must not land on the page that comes after this one.
  useEffect(() => {
    const waiting = address.current;
    return () => window.clearTimeout(waiting.later);
  }, []);

  // What the page opened with is written to both, so that they say the same.
  const written = useRef(false);
  useEffect(() => {
    if (!look || written.current) return;
    written.current = true;
    keep(look);
  });

  const choose = (next: Look, fromBelow: boolean) => {
    spread.current = fromBelow;
    if (look && JSON.stringify(next.palette) !== JSON.stringify(look.palette)) {
      setSpoken(typeof next.palette === "string" ? `Palette: ${paletteById(theme, next.palette).name}` : "Palette from your own colour");
    } else if (look && next.pair !== look.pair) setSpoken(`Typefaces: ${pairById(theme, next.pair).name}`);
    keep(next);
  };

  useEffect(() => {
    if (look) tell({ type: "rupa:look", look, spread: spread.current && !calm });
    // A change of the motion preference alone sends nothing anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look, tell]);
  useEffect(() => {
    tell({ type: "rupa:pause", paused });
  }, [paused, tell]);

  // The canvas sleeps under this page, ready for the way back, once the page covers it.
  const visit = room?.visit;
  useLayoutEffect(() => visit?.(theme.slug, arrives ? DURATION.small * 1000 : 0), [visit, theme.slug, arrives]);
  // The canvas melts into the ground this page has now, on the way back.
  const into = room?.into;
  useLayoutEffect(() => {
    if (ground) into?.(ground);
  }, [into, ground]);
  // The scene is built once the camera has landed, so that neither is held up by the other.
  const landed = room?.landed;
  useEffect(() => {
    if (!worded) return;
    let gone = false;
    void (landed?.() ?? Promise.resolve()).then(() => gone || tell({ type: "rupa:go" }));
    return () => {
      gone = true;
    };
  }, [worded, landed, tell]);
  // A crossing from the grid is drawn once this page stands.
  useLayoutEffect(arrived, []);
  // It comes back over the page before the page goes, so that nothing is cut.
  const cover = room?.cover;
  const leaving = useRef(false);
  const retrace = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    // The canvas fades in over the theme; where the grid stands instead, the two cross.
    void (cover?.() ?? Promise.resolve()).then(() => (document.querySelector(".room[data-on]") ? window.history.back() : cross(() => window.history.back())));
  }, [cover]);
  const back = useCallback(() => (reachedFromInside() ? retrace() : router.push("/")), [router, retrace]);
  const onBack = (event: MouseEvent) => {
    if (!reachedFromInside() || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    retrace();
  };

  // --- What the frame says, and the two keys, wherever they are pressed.
  // Under reduced motion and on a device that saves data a scene comes with no opening: a
  // still of the page, which the default look has, covers it until it is whole.
  const picture = (calm || saving) && isDefault ? previews[phone ? "mobile" : shownView]?.still : undefined;
  const latest = useRef({ look, paused, pictured: !!picture });
  useEffect(() => {
    latest.current = { look, paused, pictured: !!picture };
  });
  useEffect(() => {
    const press = (key: string) => {
      // What is open closes itself first.
      if (document.querySelector(":popover-open, dialog[open]")) return;
      if (key === "Escape") back();
      else setHidden((was) => !was);
    };
    const heard = (event: MessageEvent) => {
      // Checked here as well as in sentBy, where the check can be seen (docs/SECURITY.md).
      if (event.origin !== window.location.origin) return;
      const data = sentBy(event, window.location.origin, frame.current?.contentWindow ?? null);
      const message = data && readFromFrame(data);
      if (!message) return;
      if (message.type === "rupa:key") {
        pressedKey();
        return press(message.key);
      }
      if (message.type === "rupa:guide") return setAtGuide(message.shown);
      // The frame may have come after the last change.
      const { look, paused, pictured } = latest.current;
      if (look) tell({ type: "rupa:look", look });
      tell({ type: "rupa:pause", paused });
      setWorded(true);
      // A still covers the page until all of it is drawn; else the words are shown at once.
      if (message.type === "rupa:ready" || !pictured) setUp(true);
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") press("Escape");
      else if ((event.key === "h" || event.key === "H") && !(event.target as Element).closest?.("input:not([type=radio]), textarea, select")) press("h");
    };
    // A press inside the frame reaches no document of ours: an open menu closes on it too.
    const left = () => {
      if (document.activeElement !== frame.current) return;
      for (const open of document.querySelectorAll<HTMLElement>(":popover-open")) open.hidePopover();
    };
    window.addEventListener("message", heard);
    window.addEventListener("keydown", key);
    window.addEventListener("blur", left);
    return () => {
      window.removeEventListener("message", heard);
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", left);
    };
  }, [back, tell]);

  useEffect(() => {
    if (!source) return;
    const late = window.setTimeout(() => setUp(true), PATIENCE);
    return () => window.clearTimeout(late);
  }, [source]);
  useEffect(() => {
    if (!up) return;
    const gone = window.setTimeout(() => setCovered(false), GIVES_WAY);
    return () => window.clearTimeout(gone);
  }, [up]);

  // --- Copy, link, and file.
  const fetchPattern = useCallback(() => {
    fetching.current ??= fetch(`/patterns/${theme.slug}.json`)
      .then((answer) => (answer.ok ? (answer.json() as Promise<Pattern>) : Promise.reject(new Error(String(answer.status)))))
      .then((found) => {
        setPattern(found);
        return found;
      })
      .catch((error: unknown) => {
        fetching.current = undefined;
        throw error;
      });
    return fetching.current;
  }, [theme.slug]);
  // Fetched as the page opens, so that copying is instant; a failure shows when it is asked for.
  useEffect(() => {
    fetchPattern().catch(() => {});
  }, [fetchPattern]);

  // The line's width moves to that of its new words: it is by itself, and no page is laid out.
  const line = useRef<HTMLParagraphElement>(null);
  const wide = useRef(0);
  useLayoutEffect(() => {
    const element = line.current;
    if (!element || !note?.shown) return void (wide.current = 0);
    element.getAnimations().forEach((one) => one.constructor === Animation && one.cancel());
    const [from, to] = [wide.current, element.offsetWidth];
    wide.current = to;
    // Words that run to two lines would wrap anew at every width between.
    if (!from || from === to || element.offsetHeight > 48) return;
    runWidth(element, from, to);
  }, [note]);

  const say = (text: string, error = false) => setNote((was) => ({ text, error, times: (was?.times ?? 0) + 1, shown: true }));
  useEffect(() => {
    if (!note?.shown || note.error) return;
    const gone = window.setTimeout(() => setNote((was) => was && { ...was, shown: false }), STAYS);
    return () => window.clearTimeout(gone);
  }, [note]);
  useEffect(() => {
    if (copying.state !== "copied") return;
    const gone = window.setTimeout(() => setCopying((was) => ({ ...was, state: "ready" })), STAYS);
    return () => window.clearTimeout(gone);
  }, [copying]);

  const unloaded = (what: string) => say(`The ${what} did not load. Check your connection and press the button again.`, true);

  const copyPrompt = async () => {
    if (!tokens) return;
    let text: string;
    setCopying((was) => ({ ...was, state: "copying" }));
    try {
      // Already here, the clipboard is written within the press itself, which Safari asks for.
      text = prompt(pattern ?? (await fetchPattern()), tokens);
    } catch {
      setCopying((was) => ({ ...was, state: "ready" }));
      return unloaded("prompt");
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setCopying((was) => ({ ...was, state: "ready" }));
      return setByHand({ text });
    }
    setCopying((was) => ({ state: "copied", times: was.times + 1 }));
    say("Prompt copied. Paste it into your coding agent.");
  };
  const copyLink = async () => {
    if (!look) return;
    const link = new URL(addressOf(theme, look), window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      say("Link copied.");
    } catch {
      setByHand({ text: link });
    }
  };
  const download = async () => {
    if (!tokens) return;
    try {
      const url = URL.createObjectURL(new Blob([designDocument(pattern ?? (await fetchPattern()), tokens)], { type: "text/markdown" }));
      const link = Object.assign(document.createElement("a"), { href: url, download: "DESIGN.md" });
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      unloaded("design document");
    }
  };

  useEffect(() => {
    if (byHand === undefined) return;
    sheet.current?.showModal();
    if (sheet.current) growDialog(sheet.current, document.querySelector(".copy"));
    const text = sheet.current?.querySelector("textarea");
    text?.focus();
    text?.select();
  }, [byHand]);

  // --- The views. The switch answers at once; the theme moves to its place a frame later.
  const chooseView = (view: View) => {
    setChosenView(view);
    if (!document.startViewTransition || calm) return setShownView(view);
    // Which way it goes, for the styles (theme-page.css).
    document.documentElement.dataset.viewTo = view;
    const switching = document.startViewTransition(() => flushSync(() => setShownView(view)));
    pressThrough(switching);
    void switching.finished.finally(() => delete document.documentElement.dataset.viewTo);
  };
  const view: View = phone ? "mobile" : shownView;
  const slab = !phone && shownView === "mobile";

  // The default look's ground is served with the page; the chosen one is known once read.
  const vars = {
    "--default-ground": fillOf(theme, resolve(theme, defaultLook(theme))),
    ...(tokens && { "--light": tokens["color-accent"], "--theme-ground": ground }),
  } as CSSProperties;

  return (
    <main className="theme-page" data-slab={slab || undefined} data-arrive={arrives || undefined} style={vars}>
      <h1 className="sr-only">{theme.name}</h1>
      <p className="sr-only">
        A theme for your application, shown on an invented one: {theme.application}. {theme.traits.join(", ")}.
      </p>
      {/* The page's own controls come before the theme's in the order of the keyboard. */}
      {(served || look) && (
        <Dock
          theme={theme}
          served={served}
          ready={!!look}
          look={look ?? defaultLook(theme)}
          isDefault={!look || isDefault}
          phone={phone}
          view={chosenView}
          paused={paused}
          guide={guide}
          atGuide={atGuide}
          onGuide={() => {
            // The frame takes the focus, and hands it to the guide.
            frame.current?.focus();
            tell({ type: "rupa:guide" });
          }}
          hidden={hidden}
          copying={copying}
          onLook={choose}
          onDefault={() => choose(defaultLook(theme), true)}
          onView={chooseView}
          onPause={() => setPaused((was) => !was)}
          onHide={setHidden}
          onBack={onBack}
          onCopy={copyPrompt}
          onLink={copyLink}
          onDownload={download}
        />
      )}
      <div className="stage">
        {source && <iframe ref={frame} src={source} title={`${theme.name}, ${view} view`} />}
        {covered && (
          <div className="cover" data-testid="cover" data-gone={up || undefined} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {picture && <img src={picture} alt="" />}
          </div>
        )}
      </div>
      {/* Said once: as it goes it holds its words for the eye alone, which the styles draw. */}
      <p ref={line} className="note" role="status" data-error={note?.error || undefined} data-shown={note?.shown || undefined} data-said={note?.text}>
        {note?.shown ? <Swap value={note.text}>{(text) => text}</Swap> : ""}
      </p>
      <div className="sr-only" aria-live="polite">
        {spoken}
      </div>
      {/* What it shows stays while it goes back into its button. */}
      <dialog ref={sheet} className="by-hand" aria-label="Copy it by hand" onClose={(event) => shrinkDialog(event.currentTarget)}>
        <p>Your browser would not let us copy. The text is selected: copy it.</p>
        <textarea readOnly value={byHand?.text ?? ""} spellCheck={false} aria-label="The text to copy" />
        <button type="button" className="row" onClick={() => sheet.current?.close()}>
          Close
        </button>
      </dialog>
    </main>
  );
}
