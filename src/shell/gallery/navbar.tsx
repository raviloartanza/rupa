"use client";

// The navbar (DESIGN.md, Navbar; PRD, FR-09): one capsule that holds everything of the
// gallery, small at rest so that the room is seen, open while something holds it. On a
// laptop it is one row with its filters as menus; on a tablet and a phone, open, it is a
// sheet that grows out of the capsule.
import { ChevronDown, CircleHelp, Dices, LayoutGrid, Mail, Monitor, Moon, Orbit, Pause, Play, Search, Sun, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type FocusEvent, type KeyboardEvent, type RefObject, type ToggleEvent } from "react";
import { morphPopover } from "../../motion/morph";
import { CONTACT_URL, REPOSITORY_URL } from "../../site";
import { Mark } from "../brand";
import { ModeSwitch } from "../mode-switch";
import { Presence, Swap } from "../give";
import { useMark } from "../use-mark";
import { useMode } from "../use-mode";
import { useGrow, useSlide } from "../use-slide";
import type { Arrangement } from "./arrangement";
import type { Breath } from "./breath";
import { GROUP_NAMES, GROUPS, isOn, LABELS, LONGEST, type countsOf, type Group, type Query } from "./find";
import { GitHubMark } from "./github";

type Props = {
  /** Undefined until the script runs: the served page's own form. */
  open: boolean | undefined;
  /** The layout of a tablet and a phone. */
  sheet: boolean;
  breath: RefObject<Breath | undefined>;
  search: RefObject<HTMLInputElement | null>;
  query: Query;
  found: number;
  counts: ReturnType<typeof countsOf>;
  onSearch(q: string): void;
  onSubmit(): void;
  onToggle(group: Group, value: string): void;
  onClear(): void;
  onPick(): void;
  arrangement: Arrangement;
  canCanvas: boolean;
  onArrange(arrangement: Arrangement): void;
  paused: boolean;
  onPause(): void;
  onHow(): void;
  /** No theme stands: nothing to search, filter, pick, arrange, or pause. */
  empty: boolean;
  /** Out of the way while the canvas flies: not to be reached. */
  away: boolean;
};

const MODE_ICONS = { light: Sun, dark: Moon, system: Monitor };

/** Under its button, as far as the window lets it. */
function place(event: ToggleEvent<HTMLDivElement>) {
  if (event.newState !== "open") return;
  const menu = event.currentTarget;
  const opener = document.querySelector(`[popovertarget="${menu.id}"]`);
  if (!opener) return;
  const box = opener.getBoundingClientRect();
  menu.style.setProperty("--at", `${box.left + box.width / 2}px`);
  menu.style.setProperty("--over", `${box.bottom + 14}px`);
}

/** Put where it belongs before it is shown, and grown from its button. */
function opening(event: ToggleEvent<HTMLDivElement>) {
  place(event);
  morphPopover(event);
}

export function Navbar({
  open,
  sheet,
  breath,
  search,
  query,
  found,
  counts,
  onSearch,
  onSubmit,
  onToggle,
  onClear,
  onPick,
  arrangement,
  canCanvas,
  onArrange,
  paused,
  onPause,
  onHow,
  empty,
  away,
}: Props) {
  const bar = useRef<HTMLElement>(null);
  const small = useRef<HTMLButtonElement>(null);
  const full = useRef<HTMLDivElement>(null);
  const arrange = useRef<HTMLFieldSetElement>(null);
  useMark(arrange, "label:has(:checked)");
  const menus = useRef(new Set<string>());
  const mode = useMode();
  const filtering = isOn(query);
  useCapsule(bar, small, full, open, sheet);
  useSlide(full, ":scope > :not(.nav-filters, .nav-actions), :scope > .nav-filters > *, :scope > .nav-actions > *");
  useSlide(small, ":scope > *");
  useGrow(full);
  usePointerNear(bar, small, full, breath);
  useBeside(bar, sheet && !!open, breath);

  // A menu that is open holds the bar.
  const toggled = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState === "open") menus.current.add(event.currentTarget.id);
    else menus.current.delete(event.currentTarget.id);
    breath.current?.hold("menu", menus.current.size > 0);
  };

  // Only a keyboard's focus holds the bar: a button pressed by a pointer keeps it too, and
  // would hold the bar open long after the pointer had gone.
  const focused = (event: FocusEvent) => {
    if ((event.target as Element).matches(":focus-visible")) breath.current?.hold("focus", true);
  };
  const blurred = (event: FocusEvent) => {
    if (!bar.current?.contains(event.relatedTarget)) breath.current?.hold("focus", false);
  };

  const chips = (group: Group) =>
    (GROUPS[group] as readonly string[]).map((value) => {
      const on = (query[group] as string[]).includes(value);
      const count = (counts[group] as Record<string, number>)[value];
      return (
        <button key={value} type="button" className="chip" aria-pressed={on} disabled={!on && !count} onClick={() => onToggle(group, value)}>
          <span>{(LABELS[group] as Record<string, string>)[value]}</span>
          <Swap value={count} className="type-label">
            {(count) => count}
          </Swap>
        </button>
      );
    });

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") onSubmit();
    else if (event.key === "Escape") {
      // First the words, then the field, and no further.
      event.preventDefault();
      if (query.q) onSearch("");
      else event.currentTarget.blur();
    }
  };

  const at = (index: number) => ({ "--i": index }) as CSSProperties;

  return (
    <header ref={bar} className="navbar" data-open={open === undefined ? "served" : String(open)} inert={away} onFocus={focused} onBlur={blurred}>
      <div className="nav-capsule" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {/* The small form shows what is held: the keyboard goes to the controls themselves. */}
      <button ref={small} type="button" className="nav-small" tabIndex={-1} aria-hidden="true" onClick={() => breath.current?.open()}>
        <Mark />
        {!empty && <Search size={18} strokeWidth={1.75} />}
        <Presence value={filtering ? found : undefined}>
          {(found, gone) => (
            <span className="type-label presence" {...gone}>
              <Swap value={found}>{(found) => found}</Swap>
            </span>
          )}
        </Presence>
        <span className="mode-dot" data-mode={mode} />
      </button>

      <div ref={full} className="nav-full">
        <p className="nav-brand" style={at(0)}>
          <Mark />
          <span className="type-name">Rupa</span>
        </p>

        {!empty && (
          <>
            <div className="nav-search" role="search" style={at(1)}>
              <Search size={16} strokeWidth={1.75} aria-hidden="true" />
              <input
                ref={search}
                type="search"
                aria-label="Search themes"
                placeholder="Search"
                value={query.q}
                maxLength={LONGEST}
                autoComplete="off"
                enterKeyHint="search"
                onChange={(event) => onSearch(event.target.value)}
                onKeyDown={keys}
                onFocus={() => breath.current?.hold("search", true)}
                onBlur={() => breath.current?.hold("search", false)}
              />
              <Presence value={filtering ? found : undefined}>
                {(found, gone) => (
                  <span className="type-label presence" aria-hidden="true" {...gone}>
                    <Swap value={found}>{(found) => found}</Swap>
                  </span>
                )}
              </Presence>
              <Presence value={query.q ? true : undefined}>
                {(_, gone) => (
                  <button
                    type="button"
                    className="nav-icon nav-clear presence"
                    aria-label="Clear the search"
                    onClick={() => {
                      onSearch("");
                      search.current?.focus();
                    }}
                    {...gone}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </Presence>
            </div>

            <div className="nav-filters" style={at(2)}>
              {(Object.keys(GROUPS) as Group[]).map((group) =>
                sheet ? (
                  <div key={group} className="nav-row" role="group" aria-label={GROUP_NAMES[group]}>
                    <span className="type-label" aria-hidden="true">
                      {GROUP_NAMES[group]}
                    </span>
                    <div className="chips">{chips(group)}</div>
                  </div>
                ) : (
                  <div key={group}>
                    <button type="button" className="pill" popoverTarget={`filter-${group}`} data-on={query[group].length > 0 || undefined}>
                      {GROUP_NAMES[group]}
                      <Presence value={query[group].length || undefined}>
                        {(on, gone) => (
                          <span className="type-label presence" {...gone}>
                            <Swap value={on}>{(on) => on}</Swap>
                          </span>
                        )}
                      </Presence>
                      <ChevronDown size={14} aria-hidden="true" />
                    </button>
                    <div id={`filter-${group}`} popover="auto" className="menu" onBeforeToggle={opening} onToggle={toggled} role="group" aria-label={GROUP_NAMES[group]}>
                      {chips(group)}
                    </div>
                  </div>
                ),
              )}
              <Presence value={filtering ? true : undefined}>
                {(_, gone) => (
                  <button type="button" className="pill nav-reset presence" onClick={onClear} {...gone}>
                    Clear
                  </button>
                )}
              </Presence>
            </div>
          </>
        )}

        <div className="nav-actions" style={at(3)}>
          {!empty && (
            <>
              <button type="button" className="pill nav-pick" title="Pick for me" disabled={!found} onClick={onPick}>
                <Dices size={18} strokeWidth={1.5} aria-hidden="true" />
                <span className="wide">Pick for me</span>
              </button>
              <fieldset ref={arrange} className="arrange">
                <legend className="sr-only">Arrangement</legend>
                <i className="choice-mark" aria-hidden="true" />
                {(
                  [
                    ["canvas", "Canvas", Orbit],
                    ["grid", "Grid", LayoutGrid],
                  ] as const
                ).map(([value, name, Icon]) => (
                  <label key={value} title={value === "canvas" && !canCanvas ? "This device shows the grid" : name}>
                    <input
                      type="radio"
                      name="arrangement"
                      value={value}
                      checked={arrangement === value}
                      disabled={value === "canvas" && !canCanvas}
                      onChange={() => {
                        onArrange(value);
                        // Out of the way of the panels as they move.
                        if (sheet) breath.current?.drag();
                      }}
                    />
                    <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                    <span className="sr-only">{name}</span>
                    <span className="sheet-name" aria-hidden="true">
                      {name}
                    </span>
                  </label>
                ))}
              </fieldset>
            </>
          )}
          <button
            type="button"
            className="pill nav-how"
            title="How it works"
            onClick={() => {
              if (sheet) breath.current?.close();
              onHow();
            }}
          >
            <CircleHelp size={18} strokeWidth={1.5} aria-hidden="true" />
            <span className="wide">How it works</span>
          </button>
          <a className="pill nav-contact" title="Contact" href={CONTACT_URL}>
            <Mail size={18} strokeWidth={1.5} aria-hidden="true" />
            <span className="wide">Contact</span>
          </a>
          <a className="nav-icon" title="GitHub" aria-label="Rupa on GitHub" href={REPOSITORY_URL}>
            <GitHubMark />
            <span className="sheet-name" aria-hidden="true">
              GitHub
            </span>
          </a>
          {!empty && (
            <button type="button" className="nav-icon" title={paused ? "Play previews" : "Pause previews"} aria-label={paused ? "Play previews" : "Pause previews"} onClick={onPause}>
              <Swap value={paused}>{(paused) => (paused ? <Play size={18} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={18} strokeWidth={1.5} aria-hidden="true" />)}</Swap>
              <span className="sheet-name" aria-hidden="true">
                {paused ? "Play previews" : "Pause previews"}
              </span>
            </button>
          )}
          {sheet ? (
            <ModeSwitch />
          ) : (
            <>
              <button type="button" className="nav-icon" title="Mode" aria-label="Mode" popoverTarget="mode-menu">
                <Swap value={mode}>
                  {(mode) => {
                    const Icon = MODE_ICONS[mode];
                    return <Icon size={18} strokeWidth={1.5} aria-hidden="true" />;
                  }}
                </Swap>
              </button>
              <div id="mode-menu" popover="auto" className="menu" onBeforeToggle={opening} onToggle={toggled}>
                <ModeSwitch />
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/** As near as the pointer comes before the bar opens (DESIGN.md, Navbar). */
const NEAR = 24;

function usePointerNear(bar: RefObject<HTMLElement | null>, small: RefObject<HTMLElement | null>, full: RefObject<HTMLElement | null>, breath: RefObject<Breath | undefined>) {
  useEffect(() => {
    const moved = (event: PointerEvent) => {
      // A finger taps; and a hand that drags the room does not call the bar.
      if (event.pointerType === "touch" || event.buttons) return;
      const box = (bar.current!.dataset.open === "false" ? small : full).current!.getBoundingClientRect();
      const across = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
      const down = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);
      breath.current?.hold("near", Math.hypot(across, down) <= NEAR);
    };
    const gone = () => breath.current?.hold("near", false);
    window.addEventListener("pointermove", moved);
    document.documentElement.addEventListener("pointerleave", gone);
    return () => {
      window.removeEventListener("pointermove", moved);
      document.documentElement.removeEventListener("pointerleave", gone);
    };
  }, [bar, small, full, breath]);
}

/** A tap beside the open sheet, or a drag of the page, closes it. */
function useBeside(bar: RefObject<HTMLElement | null>, open: boolean, breath: RefObject<Breath | undefined>) {
  useEffect(() => {
    if (!open) return;
    const tapped = (event: MouseEvent) => {
      const target = event.target as Element;
      // What answers the visitor where they are looking is pressed as it stands.
      if (bar.current!.contains(target) || target.closest("dialog, canvas, .nothing button")) return;
      // The tap closes the sheet and does nothing else.
      event.preventDefault();
      event.stopPropagation();
      breath.current?.close();
    };
    const dragged = (event: TouchEvent) => {
      if (!bar.current!.contains(event.target as Node)) breath.current?.drag();
    };
    document.addEventListener("click", tapped, true);
    document.addEventListener("touchmove", dragged, { passive: true });
    return () => {
      document.removeEventListener("click", tapped, true);
      document.removeEventListener("touchmove", dragged);
    };
  }, [bar, open, breath]);
}

/**
 * The breathing of the capsule (DESIGN.md, Effects): three pieces behind the bar, two round
 * ends and a middle, so that it grows and shrinks by transforms alone and its ends stay
 * round. The open bar is measured; the pieces go to its size or the small one's.
 */
function useCapsule(
  bar: RefObject<HTMLElement | null>,
  small: RefObject<HTMLElement | null>,
  full: RefObject<HTMLElement | null>,
  open: boolean | undefined,
  sheet: boolean,
) {
  useLayoutEffect(() => {
    const element = bar.current;
    if (!element || open === undefined) return;
    const [start, middle, end] = element.querySelectorAll<HTMLElement>(".nav-capsule > i");

    const settle = () => {
      const [whole, little] = [full.current!, small.current!];
      // A sheet is not a capsule: there the pieces keep the small shape, and the sheet grows.
      const shown = open && !sheet;
      const width = shown ? whole.offsetWidth : little.offsetWidth;
      const height = shown ? whole.offsetHeight : little.offsetHeight;
      const size = 56;
      const scale = height / size;
      const left = (element.offsetWidth - width) / 2;
      start.style.transform = `translate(${left}px, 0) scale(${scale})`;
      // A pixel under each end, so that no seam shows between them.
      middle.style.transform = `translate(${left + height / 2 - 1}px, 0) scale(${Math.max(0, width - height + 2)}, ${scale})`;
      end.style.transform = `translate(${left + width - height}px, 0) scale(${scale})`;
    };

    settle();
    // Where the pieces first stand is taken in before they may move, or they would fly there.
    void middle.offsetWidth;
    element.setAttribute("data-placed", "");
    const watch = new ResizeObserver(settle);
    for (const one of [element, full.current!, small.current!]) watch.observe(one);
    return () => watch.disconnect();
  }, [bar, small, full, open, sheet]);
}
