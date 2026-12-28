"use client";

// The navbar (DESIGN.md, Navbar; PRD, FR-09): one capsule that holds what acts on the
// gallery, in four groups, small at rest so that the room is seen, open while something
// holds it. On a laptop it is one row; on a tablet and a phone, open, it is a small sheet
// that grows out of the capsule. Kind, Mood, Tone, and the mode open menus out of their
// buttons, and "How it works" a pop-up, which the navbar itself does not grow for.
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { Mark } from "../brand";
import { ModeSwitch } from "../mode-switch";
import { Presence, Swap } from "../give";
import { Icon, ModeSign, PlayPause } from "../icon";
import { Popover } from "../popover";
import { dropTip } from "../tip";
import { useMode } from "../use-mode";
import { useSlide } from "../use-slide";
import type { Breath } from "./breath";
import { GROUP_NAMES, GROUPS, isOn, LABELS, LONGEST, type countsOf, type Group, type Query } from "./find";
import { hideMenus } from "./menus";
import { useBody } from "./use-body";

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
  /** Opens the pop-up out of `from`; it goes back into `back`. */
  onHow(from: Element, back: Element): void;
  /** Set at each press: whether a menu was open, so that a tap that closed one does no more. */
  pressedOnMenu: RefObject<boolean>;
  /** No theme stands: nothing to search, filter, pick, or pause. */
  empty: boolean;
  /** Out of the way while the canvas flies: not to be reached. */
  away: boolean;
};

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
  pressedOnMenu,
  empty,
  away,
}: Props) {
  const bar = useRef<HTMLElement>(null);
  const small = useRef<HTMLButtonElement>(null);
  const full = useRef<HTMLDivElement>(null);
  const mode = useMode();
  /** How many times "Pick for me" has been pressed: the die turns by one face each time. */
  const [turns, setTurns] = useState(0);
  const filtering = isOn(query);
  const [menu, setMenu] = useState<string>();
  /** The menu that is open, said before React draws it, for the breath that it holds. */
  const opened = useRef<string>(undefined);
  const told = (id: string, open: boolean) => {
    opened.current = open ? id : opened.current === id ? undefined : opened.current;
    breath.current?.hold("menu", opened.current !== undefined);
    setMenu(opened.current);
  };
  useBody(bar, { open, sheet });
  useSlide(full, ":scope > :not(.nav-filters, .nav-actions), :scope > .nav-filters > *, :scope > .nav-actions > *");
  useSlide(small, ":scope > *");
  usePointerNear(bar, small, full, breath);
  useBeside(bar, sheet, open, breath, pressedOnMenu);

  // A menu has no button where the bar is out of the way, or takes its other layout.
  useEffect(() => hideMenus(bar.current), [away, sheet]);
  /** The button of a menu says whether it is open, and which it opens. */
  const opens = (id: string) => ({ popoverTarget: id, "aria-expanded": menu === id });

  // Only a keyboard's focus holds the bar: a button pressed by a pointer keeps it too, and
  // would hold the bar open long after the pointer had gone.
  const focused = (event: FocusEvent) => {
    if ((event.target as Element).matches(":focus-visible")) breath.current?.hold("focus", true);
  };
  const blurred = (event: FocusEvent) => {
    if (!bar.current?.contains(event.relatedTarget)) breath.current?.hold("focus", false);
  };

  /** A group's labels, as its menu holds them. */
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

  return (
    <header ref={bar} className="navbar" data-open={open === undefined ? "served" : String(open)} inert={away} onFocus={focused} onBlur={blurred}>
      <i className="nav-capsule" aria-hidden="true" />
      {/* The small form shows what is held: the keyboard goes to the controls themselves. */}
      <button ref={small} type="button" className="nav-small" tabIndex={-1} aria-hidden="true" onClick={() => breath.current?.open()}>
        <Mark />
        {!empty && <Icon name="search" />}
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
              <Icon name="search" />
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
                    <Icon name="close" size={18} />
                  </button>
                )}
              </Presence>
            </div>

            <i className="nav-rule" data-item aria-hidden="true" />
            <div className="nav-filters">
              {(Object.keys(GROUPS) as Group[]).map((group) => (
                <button key={group} type="button" className="pill" data-item data-on={query[group].length > 0 || undefined} {...opens(`filter-${group}`)}>
                  {GROUP_NAMES[group]}
                  <Presence value={query[group].length || undefined}>
                    {(on, gone) => (
                      <span className="type-label presence" {...gone}>
                        <Swap value={on}>{(on) => on}</Swap>
                      </span>
                    )}
                  </Presence>
                </button>
              ))}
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
        <div className="nav-actions" onClick={dropTip}>
          {!empty && (
            <button
              type="button"
              className="nav-icon nav-pick"
              data-item
              aria-label="Pick for me"
              data-tip="Pick for me"
              disabled={!found}
              onClick={() => {
                setTurns(turns + 1);
                onPick();
              }}
            >
              <Icon name="pick" style={{ rotate: `${turns * 90}deg` }} />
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
            aria-haspopup="dialog"
            data-tip="How it works"
            onClick={(event) => {
              // On a tablet and a phone the sheet is gone by the time the pop-up closes. A
              // finger's focus is let go first: given back into the sheet, WebKit takes it for a
              // keyboard's and opens the sheet again. A keyboard's goes back where it was.
              const at = document.activeElement as HTMLElement | null;
              if (sheet && bar.current!.contains(at) && !at!.matches(":focus-visible")) at!.blur();
              onHow(event.currentTarget, sheet ? small.current! : event.currentTarget);
              if (sheet) breath.current?.close();
            }}
          >
            <Icon name="how" />
            <span className="sheet-name" aria-hidden="true">
              How it works
            </span>
          </button>
          {!empty && (
            <button type="button" className="nav-icon" data-item aria-label={paused ? "Play previews" : "Pause previews"} data-tip={paused ? "Play previews" : "Pause previews"} onClick={onPause}>
              <PlayPause paused={paused} />
              <span className="sheet-name" aria-hidden="true">
                {paused ? "Play previews" : "Pause previews"}
              </span>
            </button>
          )}
          <button type="button" className="nav-icon" data-item aria-label="Mode" data-tip="Mode" {...opens("mode-menu")}>
            <ModeSign mode={mode} />
            <span className="sheet-name" aria-hidden="true">
              Mode
            </span>
          </button>
        </div>
      </div>

      {/* Beside the forms, not inside them: what they are cut and moved by is not a menu's. */}
      {!empty &&
        (Object.keys(GROUPS) as Group[]).map((group) => (
          <Popover key={group} id={`filter-${group}`} label={GROUP_NAMES[group]} width={240} className="nav-menu" below onToggle={(open) => told(`filter-${group}`, open)}>
            <div className="chips">{chips(group)}</div>
          </Popover>
        ))}
      <Popover id="mode-menu" label="Mode" width={200} className="nav-menu" below onToggle={(open) => told("mode-menu", open)}>
        <ModeSwitch onChosen={() => document.getElementById("mode-menu")?.hidePopover()} />
      </Popover>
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

/**
 * A press beside an open menu closes it at once, as does the keyboard's focus going
 * elsewhere. On a laptop the press does what it was made for as well. On a tablet and a
 * phone a tap or a drag closes what was opened last, the menu or else the sheet, and the
 * tap does nothing else.
 */
function useBeside(bar: RefObject<HTMLElement | null>, sheet: boolean, open: boolean | undefined, breath: RefObject<Breath | undefined>, pressedOnMenu: RefObject<boolean>) {
  useEffect(() => {
    const beside = (event: Event) => {
      const target = event.target as Element;
      // While the lights of the room change, the browser finds nothing under a press
      // (press.ts), which hands it to what stands there.
      if (target !== document.documentElement && !bar.current!.contains(target)) hideMenus(bar.current);
    };
    const down = (event: PointerEvent) => {
      pressedOnMenu.current = !!bar.current!.querySelector(":popover-open");
      beside(event);
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("focusin", beside);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("focusin", beside);
    };
  }, [bar, pressedOnMenu]);

  useEffect(() => {
    if (!sheet) return;
    const tapped = (event: MouseEvent) => {
      const target = event.target as Element;
      if (bar.current!.contains(target) || target.closest("dialog")) return;
      const menu = pressedOnMenu.current;
      // What answers the visitor where they are looking is pressed as it stands.
      if (!menu && (!open || target.closest("canvas, .nothing button"))) return;
      // The tap closes what was open and does nothing else.
      event.preventDefault();
      event.stopPropagation();
      if (!menu) breath.current?.close();
    };
    const dragged = (event: TouchEvent) => {
      if (!bar.current!.contains(event.target as Node) && !pressedOnMenu.current) breath.current?.drag();
    };
    document.addEventListener("click", tapped, true);
    document.addEventListener("touchmove", dragged, { passive: true });
    return () => {
      document.removeEventListener("click", tapped, true);
      document.removeEventListener("touchmove", dragged);
    };
  }, [bar, sheet, open, breath, pressedOnMenu]);
}
