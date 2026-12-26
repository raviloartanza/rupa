"use client";

// The navbar (DESIGN.md, Navbar; PRD, FR-09): one capsule that holds what acts on the
// gallery, in four groups, small at rest so that the room is seen, open while something
// holds it. On a laptop it is one row, and a filter, "How it works", and the mode open out of
// its own body; on a tablet and a phone, open, it is a sheet that grows out of the capsule.
import { CircleHelp, Dices, Monitor, Moon, Pause, Play, Search, Sun, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { Mark } from "../brand";
import { ModeSwitch } from "../mode-switch";
import { Presence, Swap } from "../give";
import { useMode } from "../use-mode";
import { useSlide } from "../use-slide";
import type { Breath } from "./breath";
import { GROUP_NAMES, GROUPS, isOn, LABELS, LONGEST, type countsOf, type Group, type Query } from "./find";
import { STEPS } from "./how-it-works";
import { useBody, type Menu } from "./use-body";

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
  paused: boolean;
  onPause(): void;
  onHow(): void;
  /** No theme stands: nothing to search, filter, pick, or pause. */
  empty: boolean;
  /** Out of the way while the canvas flies: not to be reached. */
  away: boolean;
};

const MODE_ICONS = { light: Sun, dark: Moon, system: Monitor };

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
  paused,
  onPause,
  onHow,
  empty,
  away,
}: Props) {
  const bar = useRef<HTMLElement>(null);
  const small = useRef<HTMLButtonElement>(null);
  const full = useRef<HTMLDivElement>(null);
  const mode = useMode();
  const filtering = isOn(query);
  const [menu, setMenu] = useState<Menu>();
  // A menu belongs to the row of a laptop that is in sight.
  if (menu && (sheet || away)) setMenu(undefined);
  useBody(bar, { open, sheet, menu });
  useSlide(full, ":scope > :not(.nav-filters, .nav-actions), :scope > .nav-filters > :not(.nav-panel), :scope > .nav-actions > :not(.nav-panel)");
  useSlide(small, ":scope > *");
  usePointerNear(bar, small, full, breath);
  useBeside(bar, sheet && !!open, breath);
  useLeaving(bar, menu, setMenu);

  // A menu that is open holds the bar.
  useEffect(() => breath.current?.hold("menu", menu !== undefined), [breath, menu]);
  const toggle = (name: Menu) => setMenu((held) => (held === name ? undefined : name));
  /** The button of a menu says whether it is open, and which it opens. */
  const opens = (name: Menu) => ({ "aria-expanded": menu === name, "aria-controls": name, onClick: () => toggle(name) });

  // Only a keyboard's focus holds the bar: a button pressed by a pointer keeps it too, and
  // would hold the bar open long after the pointer had gone.
  const focused = (event: FocusEvent) => {
    if ((event.target as Element).matches(":focus-visible")) breath.current?.hold("focus", true);
  };
  const blurred = (event: FocusEvent) => {
    if (!bar.current?.contains(event.relatedTarget)) breath.current?.hold("focus", false);
  };

  /** A group's labels; in a menu each comes into the body by itself. */
  const chips = (group: Group, item?: boolean) =>
    (GROUPS[group] as readonly string[]).map((value) => {
      const on = (query[group] as string[]).includes(value);
      const count = (counts[group] as Record<string, number>)[value];
      return (
        <button key={value} type="button" className="chip" data-item={item || undefined} aria-pressed={on} disabled={!on && !count} onClick={() => onToggle(group, value)}>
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

  return (
    <header ref={bar} className="navbar" data-open={open === undefined ? "served" : String(open)} data-menu={menu} inert={away} onFocus={focused} onBlur={blurred}>
      <i className="nav-capsule" aria-hidden="true" />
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
      </button>

      <div ref={full} className="nav-full">
        <p className="nav-brand" data-item>
          <Mark />
          <span className="type-name">Rupa</span>
        </p>

        {!empty && (
          <>
            <i className="nav-rule" data-item aria-hidden="true" />
            <div className="nav-search" role="search" data-item>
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

            <i className="nav-rule" data-item aria-hidden="true" />
            <div className="nav-filters">
              {(Object.keys(GROUPS) as Group[]).map((group) =>
                sheet ? (
                  <div key={group} className="nav-row" role="group" aria-label={GROUP_NAMES[group]} data-item>
                    <span className="nav-head type-interface" aria-hidden="true">
                      {GROUP_NAMES[group]}
                    </span>
                    <div className="chips">{chips(group)}</div>
                  </div>
                ) : (
                  <Fragment key={group}>
                    <button type="button" className="pill" data-item data-on={query[group].length > 0 || undefined} {...opens(`filter-${group}`)}>
                      {GROUP_NAMES[group]}
                      <Presence value={query[group].length || undefined}>
                        {(on, gone) => (
                          <span className="type-label presence" {...gone}>
                            <Swap value={on}>{(on) => on}</Swap>
                          </span>
                        )}
                      </Presence>
                    </button>
                    <div id={`filter-${group}`} className="nav-panel nav-chips" role="group" aria-label={GROUP_NAMES[group]} inert={menu !== `filter-${group}`}>
                      {chips(group, true)}
                    </div>
                  </Fragment>
                ),
              )}
              <Presence value={filtering ? true : undefined}>
                {(_, gone) => (
                  <button type="button" className="pill nav-reset presence" data-item onClick={onClear} {...gone}>
                    Clear
                  </button>
                )}
              </Presence>
            </div>
          </>
        )}

        <i className="nav-rule" data-item aria-hidden="true" />
        <div className="nav-actions">
          {!empty && (
            <button type="button" className="nav-icon nav-pick" data-item aria-label="Pick for me" data-tip="Pick for me" disabled={!found} onClick={onPick}>
              <Dices size={18} strokeWidth={1.5} aria-hidden="true" />
              <span className="sheet-name" aria-hidden="true">
                Pick for me
              </span>
            </button>
          )}
          <button
            type="button"
            className="nav-icon nav-how"
            data-item
            aria-label="How it works"
            data-tip="How it works"
            {...(sheet
              ? {
                  onClick: () => {
                    breath.current?.close();
                    onHow();
                  },
                }
              : opens("nav-how"))}
          >
            <CircleHelp size={18} strokeWidth={1.5} aria-hidden="true" />
            <span className="sheet-name" aria-hidden="true">
              How it works
            </span>
          </button>
          {!sheet && (
            <div id="nav-how" className="nav-panel nav-steps" role="group" aria-label="How it works" inert={menu !== "nav-how"}>
              <ol>
                {STEPS.map(([title, text], i) => (
                  <li key={title} data-item>
                    <span className="type-label" aria-hidden="true">
                      {i + 1}
                    </span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {!empty && (
            <button type="button" className="nav-icon" data-item aria-label={paused ? "Play previews" : "Pause previews"} data-tip={paused ? "Play previews" : "Pause previews"} onClick={onPause}>
              <Swap value={paused}>{(paused) => (paused ? <Play size={18} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={18} strokeWidth={1.5} aria-hidden="true" />)}</Swap>
              <span className="sheet-name" aria-hidden="true">
                {paused ? "Play previews" : "Pause previews"}
              </span>
            </button>
          )}
          {sheet ? (
            <div className="nav-mode" data-item>
              <ModeSwitch named />
            </div>
          ) : (
            <>
              <button type="button" className="nav-icon" data-item aria-label="Mode" data-tip="Mode" {...opens("mode-menu")}>
                <Swap value={mode}>
                  {(mode) => {
                    const Icon = MODE_ICONS[mode];
                    return <Icon size={18} strokeWidth={1.5} aria-hidden="true" />;
                  }}
                </Swap>
              </button>
              <div id="mode-menu" className="nav-panel" role="group" aria-label="Mode" inert={menu !== "mode-menu"}>
                <div data-item>
                  <ModeSwitch />
                </div>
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
 * An open menu closes on a press beside the bar, on Escape, and where the keyboard's focus
 * goes elsewhere. A press does what it was made for as well.
 */
function useLeaving(bar: RefObject<HTMLElement | null>, menu: Menu | undefined, setMenu: (menu: Menu | undefined) => void) {
  useEffect(() => {
    if (!menu) return;
    const outside = (event: Event) => {
      if (bar.current!.contains(event.target as Node)) return;
      // While the lights of the room change, the browser finds nothing under a press
      // (press.ts): one on the body is told by its place.
      if (event instanceof PointerEvent) {
        const { left, top, right, bottom } = bar.current!.querySelector(".nav-capsule")!.getBoundingClientRect();
        if (event.clientX >= left && event.clientX < right && event.clientY >= top && event.clientY < bottom) return;
      }
      setMenu(undefined);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // The gallery's own Escape comes after, and clears or flies back (gallery.tsx).
      event.preventDefault();
      setMenu(undefined);
      const opener = bar.current!.querySelector<HTMLElement>(`[aria-controls="${menu}"]`);
      if (bar.current!.contains(document.activeElement) || document.activeElement === document.body) opener?.focus({ focusVisible: true } as FocusOptions);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [bar, menu, setMenu]);
}
