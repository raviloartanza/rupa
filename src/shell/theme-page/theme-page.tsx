"use client";

// The pages of one theme (PRD, FR-12 to FR-22): the theme filling the window in its frame,
// and the dock over it. Which page is in view is the address's to say; the frame holds them
// all, and is told by message. The frame is the carrier's (shell/carrier.ts), which this page claims:
// it has been brought here behind the dark of the way in, or stands here as the address is
// opened. The
// look is read from the address, else from this browser's storage, and written back to both;
// the frame is told of each change by message and never loaded again (docs/ARCHITECTURE.md,
// Data Flow).
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { defaultLook } from "../../engine/look";
import { darkOf } from "../../engine/dark";
import type { ToFrame } from "../../engine/messages";
import { intoGuide, pageOfAddress, pagesOf, themeAddress, type Page } from "../../engine/pages";
import { paletteById } from "../../engine/palette";
import { prompt } from "../../engine/prompt";
import { pairById, resolve } from "../../engine/resolve";
import type { Look, Pattern, Theme } from "../../engine/types";
import type { Previews } from "../../themes";
import { savesData } from "../../canvas/support";
import { tracing } from "../../meter";
import { growDialog, shrinkDialog } from "../../motion/morph";
import { runWidth } from "../../motion/slide";
import { Swap } from "../give";
import { useRoom } from "../room";
import { useClient } from "../use-client";
import { Dock, type Copying } from "./dock";
import { frameAddress, reachedFromInside } from "./handoff";
import { pressedKey } from "../gallery/by-keys";
import { darkKey, groundKey, initialLook, lookKey, stored } from "./look";
import { useMedia } from "./use-media";
import "./theme-page.css";

/** What stands for "not read yet": the server knows no storage. What the browser reads
    begins with "=", so no kept text can stand for it. */
const SERVER = "";
/** Where the controls are a phone's: upright in two rows, on its side in one. */
const UPRIGHT = "(max-width: 599px), (max-width: 679px) and (min-height: 501px)";
const LYING = "(orientation: landscape) and (max-height: 500px) and (min-width: 600px)";
/** The dock comes when the theme's page stands, and no later than this after the way in has
    ended: a theme that is slow to arrive must not leave the visitor without it. */
const DOCK_WAITS = 5000;
/** How long a message stays. */
const STAYS = 4000;
/** How long the sentence after a copy stands, where nothing points at it (DESIGN.md, Prompt taken). */
const PASTE_STAYS = 5000;
/** How long a page's name stands after a finger pressed its icon (DESIGN.md, Theme page). */
const NAME_STAYS = 1500;
/** As long as a step back in the history is given to leave this page. */
const STEPS_BACK = 600;

const kept = (slug: string) => {
  try {
    return window.localStorage.getItem(lookKey(slug));
  } catch {
    return null; // a browser that refuses storage still works; it just forgets
  }
};

/** What was said keeps its words as it fades. `paste`: the sentence after a copy, which stands a
    little longer and waits while it is pointed at. `name`: a page's name, for the eye of a
    finger's user alone, as the icon's own name has been read already. */
type Note = { text: string; error?: boolean; paste?: boolean; name?: boolean; times: number; shown: boolean };

export function ThemePage({ theme, previews, guide }: { theme: Theme; previews: Previews; guide?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const pages = pagesOf({ docs: guide });
  const page = pageOfAddress(pathname, theme.slug, pages);
  const room = useRoom();
  const read = useClient<string>(() => `=${kept(theme.slug) ?? ""}`, SERVER);
  // The page is built without knowing it, so its dock comes with it in the default look.
  const [served] = useState(() => read === SERVER);
  const [look, setLook] = useState<Look>();
  // Read once: from then on the page holds the look and writes it back.
  if (!look && read !== SERVER) setLook(initialLook(theme, read.slice(1)));
  const tokens = look && resolve(theme, look);
  const ground = tokens?.["color-ground"];
  const isDefault = !!look && stored(theme, look) === null;

  const phone = useMedia(UPRIGHT);
  const lying = useMedia(LYING);
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  /** The frame is then covered by its still: no video is fetched that was not asked for (PRD,
      FR-02). */
  const saving = useClient<string>(() => (savesData() ? "saves" : ""), "");
  const [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState(false);
  /** The frame was carried here from the gallery: it is not this page's to make. */
  const [carried] = useState(() => !!room?.way.holds(theme.slug));
  /** The theme's page stands, its words at least, and the way to it has ended. */
  const [stands, setStands] = useState(false);
  /** The page the frame is on, or on its way to. Until it says, the one it was made with. */
  const [framed, setFramed] = useState(page);
  /** On a phone the dock draws together while the page is used. */
  const [slim, setSlim] = useState(false);
  /** The dock goes before the way back sets out. */
  const [leaving, setLeaving] = useState(false);
  const [copying, setCopying] = useState<Copying>({ state: "ready", times: 0 });
  const [note, setNote] = useState<Note>();
  const [spoken, setSpoken] = useState("");
  /** What is given to copy by hand. A new one each time, so that the sheet opens again. */
  const [byHand, setByHand] = useState<{ text: string }>();
  const [pattern, setPattern] = useState<Pattern>();

  const sheet = useRef<HTMLDialogElement>(null);
  const fetching = useRef<Promise<Pattern>>(undefined);
  /** The next look comes in from the dock upward, rather than at once. */
  const spread = useRef(false);

  const carrier = room?.carrier;
  const tell = useCallback((message: ToFrame) => carrier?.().tell(message), [carrier]);

  /** Keeps a look, in this browser's storage. */
  const keep = useCallback(
    (next: Look) => {
      setLook(next);
      try {
        const value = stored(theme, next);
        if (value) {
          window.localStorage.setItem(lookKey(theme.slug), value);
          window.localStorage.setItem(groundKey(theme.slug), resolve(theme, next)["color-ground"]);
          window.localStorage.setItem(darkKey(theme.slug), darkOf(theme, next));
        } else {
          window.localStorage.removeItem(lookKey(theme.slug));
          window.localStorage.removeItem(groundKey(theme.slug));
          window.localStorage.removeItem(darkKey(theme.slug));
        }
      } catch {
        // Refused storage: the look holds as long as the page does.
      }
    },
    [theme],
  );

  // What the page opened with is written again: the theme's colours may have changed since.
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

  // Under reduced motion and on a device that saves data a scene comes with no opening: a
  // still of the page, which the default look has, covers it until it is whole.
  const picture = (calm || saving) && isDefault ? previews[phone ? "mobile" : "desktop"]?.still : undefined;

  // The frame of an address opened directly is made here, with the look it is first read with
  // and at the page of its address; later ones reach it by message.
  const first = useRef<string>(undefined);
  useLayoutEffect(() => {
    if (!look || !carrier || carried) return;
    if (!first.current) {
      // A link into the guide, from before it had a page of its own, leads to it.
      const { hash, search, hostname } = window.location;
      const linked = guide && intoGuide(hash);
      // The trace is asked of this page's address, and the frame has to hear of it too.
      first.current = frameAddress(theme.slug, stored(theme, look), { trace: tracing(hostname, search), page: linked ? "docs" : page }) + (linked ? hash : "");
      if (linked && page !== "docs") router.replace(themeAddress(theme.slug, "docs") + search + hash, { scroll: false });
    }
    carrier().load(theme.slug, first.current, theme.name);
    carrier().stand(picture);
  }, [look, carrier, theme, carried, picture, guide, page, router]);

  /** The frame is asked for the page of the address, once it listens. */
  useEffect(() => {
    tell({ type: "rupa:page", page });
  }, [page, tell]);

  const open = useCallback(
    (next: Page) => {
      setSlim(false);
      if (next !== page) router.push(themeAddress(theme.slug, next) + window.location.search, { scroll: false });
    },
    [page, router, theme.slug],
  );

  // How many steps of the history this theme's pages have taken since its first, so that the
  // way back to the gallery passes all of them at once. Kept with each entry, so that it holds
  // over the browser's own steps back and forth.
  const depth = useRef<number>(undefined);
  useEffect(() => {
    const state = (window.history.state ?? {}) as { rupaDepth?: unknown };
    if (typeof state.rupaDepth === "number") depth.current = state.rupaDepth;
    else {
      depth.current = depth.current === undefined ? 0 : depth.current + 1;
      window.history.replaceState({ ...state, rupaDepth: depth.current }, "");
    }
  }, [pathname]);

  // The canvas sleeps under this page, ready for the way back.
  const visit = room?.visit;
  useLayoutEffect(() => visit?.(theme.slug), [visit, theme.slug]);
  // The way back goes into the dark of the look this page has now.
  const way = room?.way;
  const dark = look && darkOf(theme, look);
  useLayoutEffect(() => {
    if (dark) way?.dark(dark);
  }, [way, dark]);

  const going = useRef(false);
  const retrace = useCallback(
    (step: () => void) => {
      if (going.current) return;
      going.current = true;
      setLeaving(true);
      const here = window.location.pathname;
      // The page dims before the step is taken.
      void (way?.back() ?? Promise.resolve()).then(() => {
        // The browser may have gone back by itself meanwhile: one step is enough.
        if (window.location.pathname === here) step();
      });
    },
    [way],
  );
  const back = useCallback(
    () =>
      retrace(() => {
        if (!reachedFromInside()) return router.push("/");
        const home = themeAddress(theme.slug, "landing");
        /** Still on a page of this theme. */
        const inside = () => window.location.pathname === home || window.location.pathname.startsWith(`${home}/`);
        window.history.go(-1 - (depth.current ?? 0));
        // Should a step have been one of the frame's own, or nobody's, the way ends short, still
        // in the theme: the gallery is asked for by its address. A step that left the theme, and
        // was then taken again forward, is neither.
        const late = window.setTimeout(() => inside() && router.push("/"), STEPS_BACK);
        window.addEventListener("popstate", () => inside() || window.clearTimeout(late), { once: true });
      }),
    [router, retrace, theme.slug],
  );
  const onBack = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    back();
  };

  // --- What the frame says, and the two keys, wherever they are pressed.
  const latest = useRef({ look, paused, page, phone });
  useEffect(() => {
    latest.current = { look, paused, page, phone };
  });
  // From the moment the page is in the document: a key may be pressed right then.
  useLayoutEffect(() => {
    if (!carrier) return;
    let gone = false;
    const press = (key: string) => {
      // What is open closes itself first.
      if (document.querySelector(":popover-open, dialog[open]")) return;
      if (key === "Escape") back();
      else setHidden((was) => !was);
    };
    const unheard = carrier().listen((message) => {
      if (message.type === "rupa:key") {
        pressedKey();
        return press(message.key);
      }
      if (message.type === "rupa:moving") return setFramed(message.page);
      if (message.type === "rupa:used") return void (latest.current.phone && setSlim(true));
      // The frame may have come after the last change.
      const { look, paused, page } = latest.current;
      if (look) tell({ type: "rupa:look", look });
      tell({ type: "rupa:pause", paused });
      tell({ type: "rupa:page", page });
      void way?.landed().then(() => gone || setStands(true));
    });
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Escape") press("Escape");
      else if ((event.key === "h" || event.key === "H") && !(event.target as Element).closest?.("input:not([type=radio]), textarea, select")) press("h");
    };
    // A press inside the frame reaches no document of ours: an open menu closes on it too.
    const left = () => {
      if (document.activeElement !== carrier().frame) return;
      for (const open of document.querySelectorAll<HTMLElement>(":popover-open")) open.hidePopover();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("blur", left);
    return () => {
      gone = true;
      unheard();
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", left);
    };
  }, [back, tell, carrier, way]);

  useEffect(() => {
    let late = 0;
    let gone = false;
    void (way?.landed() ?? Promise.resolve()).then(() => {
      if (!gone) late = window.setTimeout(() => setStands(true), DOCK_WAITS);
    });
    return () => {
      gone = true;
      window.clearTimeout(late);
    };
  }, [way]);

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

  const [pointed, setPointed] = useState(false);
  const say = (text: string, kind: Pick<Note, "error" | "paste" | "name"> = {}) => {
    setPointed(false);
    setNote((was) => ({ text, ...kind, times: (was?.times ?? 0) + 1, shown: true }));
  };
  useEffect(() => {
    if (!note?.shown || note.error || (note.paste && pointed)) return;
    const gone = window.setTimeout(() => setNote((was) => was && { ...was, shown: false }), note.name ? NAME_STAYS : note.paste ? PASTE_STAYS : STAYS);
    return () => window.clearTimeout(gone);
  }, [note, pointed]);
  useEffect(() => {
    if (copying.state !== "copied") return;
    const gone = window.setTimeout(() => setCopying((was) => ({ ...was, state: "ready" })), STAYS);
    return () => window.clearTimeout(gone);
  }, [copying]);

  const copyPrompt = async () => {
    if (!tokens) return;
    let text: string;
    setCopying((was) => ({ ...was, state: "copying" }));
    try {
      // Already here, the clipboard is written within the press itself, which Safari asks for.
      text = prompt(pattern ?? (await fetchPattern()), tokens);
    } catch {
      setCopying((was) => ({ ...was, state: "ready" }));
      return say("The prompt did not load. Check your connection and press the button again.", { error: true });
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setCopying((was) => ({ ...was, state: "ready" }));
      return setByHand({ text });
    }
    setCopying((was) => ({ state: "copied", times: was.times + 1 }));
    say("Paste it into your coding agent, which fetches the rest from Rupa.", { paste: true });
  };

  useEffect(() => {
    if (byHand === undefined) return;
    sheet.current?.showModal();
    if (sheet.current) growDialog(sheet.current, document.querySelector(".copy"));
    const text = sheet.current?.querySelector("textarea");
    text?.focus();
    text?.select();
  }, [byHand]);

  // The default look's ground is served with the page; the chosen one is known once read.
  const vars = {
    "--default-ground": resolve(theme, defaultLook(theme))["color-ground"],
    ...(tokens && { "--light": tokens["color-accent"], "--theme-ground": ground }),
  } as CSSProperties;

  return (
    <main className="theme-page" data-leaving={leaving || undefined} style={vars}>
      <h1 className="sr-only">{theme.name}</h1>
      <p className="sr-only">
        A theme for your application, shown on an invented one: {theme.application}. {theme.traits.join(", ")}.
      </p>
      {/* The page's own controls come before the theme's in the order of the keyboard. */}
      {(served || (look && (!carried || stands))) && (
        <Dock
          theme={theme}
          served={served}
          ready={!!look}
          look={look ?? defaultLook(theme)}
          isDefault={!look || isDefault}
          shape={lying ? "lying" : phone ? "upright" : "wide"}
          paused={paused}
          pages={pages}
          page={page}
          framed={framed}
          slim={slim && phone && !lying}
          onPage={open}
          onName={(name) => say(name, { name: true })}
          hidden={hidden}
          copying={copying}
          onLook={choose}
          onDefault={() => choose(defaultLook(theme), true)}
          onPause={() => setPaused((was) => !was)}
          onHide={setHidden}
          onBack={onBack}
          onCopy={copyPrompt}
        />
      )}
      {/* The ground of the look, under a frame that has not spoken yet: of an address opened
          directly, for one carried here brings its own. */}
      {!carried && <div className="stage" aria-hidden="true" />}
      {/* Said once: as it goes it holds its words for the eye alone, which the styles draw. */}
      <p
        ref={line}
        className="note"
        role="status"
        data-error={note?.error || undefined}
        data-paste={note?.paste || undefined}
        data-name={note?.name || undefined}
        data-shown={note?.shown || undefined}
        data-said={note?.text}
        onPointerEnter={() => setPointed(true)}
        onPointerLeave={() => setPointed(false)}
      >
        {note?.shown ? <Swap value={note.text}>{(text) => <span aria-hidden={note.name || undefined}>{text}</span>}</Swap> : ""}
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
