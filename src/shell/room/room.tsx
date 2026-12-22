"use client";

// The fitting room (PRD, FR-07 to FR-20): the frame, the six settings, the pattern, and
// what takes it away. It holds the fitting: from the address or the storage, to the frame
// by message, and back to both.

import { ChevronLeft, ChevronRight, ExternalLink, Laptop, Smartphone, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { designDocument } from "../../engine/document";
import { prompt } from "../../engine/prompt";
import { resolve } from "../../engine/resolve";
import { defaultSettings } from "../../engine/settings";
import type { Pattern, SettingName, Settings, Theme } from "../../engine/types";
import { CUT_SHORT, DURATION, isReduced } from "../../motion";
import { parseQuery, queryToParams, type Panel } from "../gallery/query";
import { ModeCord } from "../mode-cord";
import { Stitch } from "../stitch";
import { fittingKey, forget, keep, recall } from "../storage";
import { arrived, placeLeft, travel, visit, type Way } from "../travel";
import { announce, useClient } from "../use-client";
import { Alterations, TITLES, valueName } from "./alterations";
import { Cut, type CutOf } from "./cut";
import { alter, change, fittingSearch, neighbours, openFitting, reset, storedFitting } from "./fitting";
import { fetchPattern, patternLines } from "./pattern";
import { PatternSheet } from "./sheet";
import { Stage, VIEWS, type StageHandle, type View, type Width } from "./stage";
import { toClipboard, toFile } from "./take";
import { READY, TakeButtons, type Taken } from "./take-buttons";

const PHONE = "(max-width: 767px)";
/** The laptop's layout: alterations stand beside the frame. */
const BESIDE = "(min-width: 1024px)";
/** Paper left around a button that is cut out, in pixels. */
const AROUND = 12;
const WIDTHS = { laptop: { name: "Laptop", Icon: Laptop }, phone: { name: "Phone", Icon: Smartphone } } as const;

const NO_PATTERN = "The prompt did not arrive. Check your connection, then try again.";

function useNarrow() {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(PHONE);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

/** A press that is the browser's to follow: with a key held, or not the main button. */
const elsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * The address carries the fitting. After a turn of the event loop: as a page opens, the
 * router is not yet listening, and would forget what it keeps beside the address.
 */
function writeAddress(search: string) {
  window.setTimeout(() => window.history.replaceState(null, "", window.location.pathname + search));
}

export function Room({ theme, panels }: { theme: Theme; panels: Panel[] }) {
  const slug = theme.slug;
  const router = useRouter();
  // The fitting is in the address, or in the browser, or it is the default cut. On the way
  // from another room the address is still that room's as this is first drawn.
  const found = useClient(
    () =>
      window.location.pathname === `/themes/${slug}`
        ? JSON.stringify(openFitting(theme, window.location.search, recall(fittingKey(slug))))
        : "",
    "",
  );
  const [settings, setSettings] = useState<Settings>(() => defaultSettings(theme));
  const [opened, setOpened] = useState(false);
  if (found && !opened) {
    setSettings(JSON.parse(found) as Settings);
    setOpened(true);
  }
  // The settings as they are now, for what runs before the next drawing of the page.
  const now = useRef(settings);
  useLayoutEffect(() => void (now.current = settings), [settings]);

  const narrow = useNarrow();
  const [view, setView] = useState<View>("landing");
  const [chosen, setChosen] = useState<Width>();
  const width = chosen ?? (narrow ? "phone" : "laptop");
  const stage = useRef<StageHandle>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [pattern, setPattern] = useState<Pattern>();
  const [failed, setFailed] = useState(false);
  const [reading, setReading] = useState(false);
  const [everRead, setEverRead] = useState(false);
  const [byHand, setByHand] = useState(false);
  const [live, setLive] = useState(false);
  const [taken, setTaken] = useState<Taken>(READY);
  const [cut, setCut] = useState<CutOf & { key: number }>();
  const [said, setSaid] = useState("");

  // The way back, and the themes on either side, are those of the rail as it was left.
  const left = useClient(() => placeLeft().search, "");
  const beside = useMemo(() => {
    const query = parseQuery(new URLSearchParams(left));
    const params = queryToParams(query);
    return { back: params.size ? `/?${params}` : "/", ...neighbours(panels, query, slug) };
  }, [left, panels, slug]);

  useLayoutEffect(() => {
    visit(slug);
    arrived();
  }, [slug]);

  // An address that opened the room says the whole fitting from here on.
  useEffect(() => {
    if (opened) writeAddress(fittingSearch(theme, now.current));
  }, [opened, theme]);

  useEffect(() => void fetchPattern(slug).then(setPattern, () => setFailed(true)), [slug]);

  function load() {
    setFailed(false);
    fetchPattern(slug).then(setPattern, () => setFailed(true));
  }

  // The sheet follows a little behind, so that the control under the finger does not wait.
  const shown = useDeferredValue(settings);
  const lines = useMemo(() => (everRead && pattern ? patternLines(pattern, theme, shown) : undefined), [everRead, pattern, theme, shown]);

  // ---- alterations --------------------------------------------------------------------

  function record(next: Settings) {
    const kept = storedFitting(theme, next);
    if (kept) keep(fittingKey(slug), kept);
    else forget(fittingKey(slug));
    writeAddress(fittingSearch(theme, next));
    announce();
  }

  function wear(next: Settings, sliding: boolean) {
    setLive(sliding);
    if (fittingSearch(theme, next) === fittingSearch(theme, now.current)) return;
    now.current = next;
    setSettings(next);
    stage.current?.show(next, sliding);
    setTaken(READY);
    setByHand(false);
  }

  const say = (name: SettingName) => setSaid(`${TITLES[name]}: ${valueName(theme, now.current, name)}`);

  function onAlter(name: SettingName, value: string, sliding: boolean) {
    wear(alter(theme, now.current, change(name, value)), sliding);
    if (sliding) return;
    record(now.current);
    say(name);
  }

  function onSettle(name: SettingName) {
    setLive(false);
    record(now.current);
    say(name);
  }

  function onReset(name?: SettingName) {
    wear(reset(theme, now.current, name), false);
    record(now.current);
    if (name) say(name);
    else setSaid("All settings are back to the default cut.");
  }

  // ---- taking it away -----------------------------------------------------------------

  const madeFor = (pattern: Pattern) => prompt(pattern, resolve(theme, now.current));

  function openSheet() {
    opener.current = document.activeElement as HTMLElement;
    if (failed) load();
    setEverRead(true);
    setReading(true);
  }

  function closeSheet() {
    const inside = sheet.current?.contains(document.activeElement);
    setReading(false);
    setByHand(false);
    if (inside) opener.current?.focus({ preventScroll: true });
  }

  async function onCopy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    setTaken({ state: "copying" });
    // Handed to the clipboard at the press, before anything is waited for.
    const text = pattern ? madeFor(pattern) : fetchPattern(slug).then(madeFor);
    try {
      await toClipboard(text);
    } catch {
      const whole = await Promise.resolve(text).catch(() => null);
      if (whole === null) return setTaken({ state: "ready", said: NO_PATTERN, wrong: true });
      if (!pattern) load();
      setByHand(true);
      if (!reading) openSheet();
      return setTaken({
        state: "ready",
        said: "Your browser would not let us copy. The text is selected: copy it by hand.",
        wrong: true,
      });
    }
    setTaken({ state: "copied", said: "Prompt copied. Paste it into your coding agent." });
    if (isReduced()) return;
    // Beside the frame: paper off the open sheet, else the whole foot of alterations, large
    // enough to be seen. On a tablet and a phone, what is around the button, sooner.
    const beside = window.matchMedia(BESIDE).matches;
    const paper = beside && sheet.current?.open ? sheet.current.querySelector<HTMLElement>(".pattern-paper") : null;
    const foot = beside ? button.closest<HTMLElement>(".take") : null;
    setCut({
      key: event.timeStamp,
      piece: paper ?? foot ?? button,
      margin: paper || foot ? 0 : AROUND,
      out: !paper,
      into: button,
      seconds: beside ? DURATION.scene : CUT_SHORT,
    });
  }

  async function onDownload() {
    try {
      const whole = pattern ?? (await fetchPattern(slug));
      toFile("DESIGN.md", designDocument(whole, resolve(theme, now.current)));
      setTaken({ state: taken.state, said: "DESIGN.md is saved. Put it at the root of your project." });
    } catch {
      setTaken({ state: "ready", said: NO_PATTERN, wrong: true });
    }
  }

  async function onLink() {
    const link = window.location.origin + window.location.pathname + fittingSearch(theme, now.current);
    try {
      await toClipboard(link);
      setTaken({ state: taken.state, said: "Link copied. It opens this fitting for whoever has it." });
    } catch {
      setTaken({
        state: taken.state,
        said: (
          <>
            Your browser would not let us copy. The link: <span className="take-address">{link}</span>
          </>
        ),
        wrong: true,
      });
    }
  }

  // ---- the way on and back ------------------------------------------------------------

  const go = (way: Way, href: string, options?: { scroll: boolean }) => (event: MouseEvent) => {
    if (elsewhere(event)) return;
    event.preventDefault();
    travel(way, () => router.push(href, options));
  };

  const take = (
    <TakeButtons taken={taken} onCopy={onCopy} onDownload={onDownload} onLink={onLink} onRead={reading ? closeSheet : openSheet} reading={reading} />
  );

  return (
    <div className="room" data-reading={reading || undefined}>
      <header className="room-bar">
        <Link href={beside.back} className="bar-link room-back" aria-label="Back to the rail" onClick={go("hang", beside.back, { scroll: false })}>
          <Undo2 size={18} aria-hidden="true" />
          <span className="bar-label">Back to the rail</span>
          <Stitch />
        </Link>
        <div className="room-name">
          <h1 className="type-heading">{theme.name}</h1>
          <p className="type-interface">{theme.mood[0].toUpperCase() + theme.mood.slice(1)}</p>
        </div>
        <div className="room-switches">
          <div role="group" aria-label="View" className="switch">
            {Object.entries(VIEWS).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="switch-option type-interface"
                aria-pressed={view === value}
                onClick={() => setView(value as View)}
              >
                {label}
                <Stitch />
                <Stitch under />
              </button>
            ))}
          </div>
          <div role="group" aria-label="Width" className="switch">
            {Object.entries(WIDTHS).map(([value, { name, Icon }]) => (
              <button
                key={value}
                type="button"
                className="switch-option"
                aria-label={`${name} width`}
                aria-pressed={width === value}
                onClick={() => width !== value && stage.current?.resize(() => setChosen(value as Width))}
              >
                <Icon size={18} aria-hidden="true" />
                <Stitch />
                <Stitch under />
              </button>
            ))}
          </div>
          <a
            className="bar-link room-full"
            href={`/frame/${slug}/${view}${fittingSearch(theme, settings)}`}
            target="_blank"
            rel="noopener"
            aria-label="Open full size in a new tab"
          >
            <ExternalLink size={18} aria-hidden="true" />
            <span className="bar-label">Full size</span>
            <Stitch />
          </a>
        </div>
        <nav aria-label="Other themes" className="room-others">
          {beside.previous && (
            <Link
              href={`/themes/${beside.previous.slug}`}
              className="bar-link"
              aria-label={`Previous theme: ${beside.previous.name}`}
              onClick={go("previous", `/themes/${beside.previous.slug}`)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
              <span className="bar-label">{beside.previous.name}</span>
              <Stitch />
            </Link>
          )}
          {beside.next && (
            <Link
              href={`/themes/${beside.next.slug}`}
              className="bar-link"
              aria-label={`Next theme: ${beside.next.name}`}
              onClick={go("next", `/themes/${beside.next.slug}`)}
            >
              <span className="bar-label">{beside.next.name}</span>
              <ChevronRight size={20} aria-hidden="true" />
              <Stitch />
            </Link>
          )}
        </nav>
        <ModeCord />
      </header>
      {/* Alterations stand before the frame: a whole page is in there to be tabbed through. */}
      <main className="room-main">
        <aside className="alterations" aria-label="Alterations">
          <Alterations
            theme={theme}
            settings={settings}
            tabbed={narrow}
            onAlter={onAlter}
            onSettle={onSettle}
            onReset={onReset}
            onLocked={(name) => setSaid(`${TITLES[name]} is locked. ${theme.locks[name]}`)}
          >
            {take}
          </Alterations>
        </aside>
        <Stage ref={stage} theme={theme} view={view} width={width} narrow={narrow} settings={opened ? settings : undefined} />
        <PatternSheet
          ref={sheet}
          open={reading}
          lines={lines}
          failed={failed}
          onRetry={load}
          live={live}
          byHand={byHand}
          onLines={() => setByHand(false)}
          onClose={closeSheet}
        >
          {/* A refused copy is said once, above the text it left selected. */}
          <TakeButtons taken={byHand ? READY : taken} onCopy={onCopy} onDownload={onDownload} onLink={onLink} />
        </PatternSheet>
      </main>
      <p role="status" className="sr-only">
        {said}
      </p>
      {cut && <Cut {...cut} key={cut.key} onDone={() => setCut(undefined)} />}
    </div>
  );
}
