"use client";

// The filters as cloth labels, the switch between rail and wall, and "Pick for me". On
// the laptop the labels stand in the bar; below it they are a sheet from the bottom.

import { Dices, GalleryHorizontal, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { DURATION, gsap, isReduced } from "../../motion";
import { Stitch } from "../stitch";
import type { Arrangement } from "../storage";
import { countOf, MOODS, TONES, USES, type Filter, type Panel, type Query } from "./query";

const GROUPS: [Filter, string, readonly string[]][] = [
  ["mood", "Mood", MOODS],
  ["tone", "Tone", TONES],
  ["use", "Good for", USES],
];

const titled = (value: string) => value[0].toUpperCase() + value.slice(1);

type Filtering = { panels: Panel[]; query: Query; onQuery: (query: Query) => void };

function Labels({ panels, query, onQuery }: Filtering) {
  return GROUPS.map(([filter, title, values]) => (
    <div key={filter} role="group" aria-label={title} className="label-group">
      <span className="label-title type-measure" aria-hidden="true">
        {title}
      </span>
      {values.map((value) => {
        const count = countOf(panels, query, filter, value as never);
        const pressed = query[filter] === value;
        return (
          <button
            key={value}
            type="button"
            className="label type-interface"
            aria-pressed={pressed}
            disabled={!count && !pressed}
            onClick={() => onQuery({ ...query, [filter]: pressed ? null : value })}
          >
            {titled(value)} <span className="type-measure">{count}</span>
            <Stitch />
            <Stitch under />
          </button>
        );
      })}
    </div>
  ));
}

type Props = Filtering & {
  count: string;
  none: boolean;
  arrangement: Arrangement;
  onArrangement: (arrangement: Arrangement) => void;
  onPick: () => void;
  onClear: () => void;
  /** The search field of the phone, which has it here. */
  children: ReactNode;
};

export function FilterBar({ count, none, arrangement, onArrangement, onPick, onClear, children, ...filtering }: Props) {
  const sheet = useRef<HTMLDialogElement>(null);
  const chosen = GROUPS.filter(([filter]) => filtering.query[filter]).length;

  function open() {
    const dialog = sheet.current!;
    dialog.showModal();
    if (isReduced()) gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: DURATION.press });
    else gsap.fromTo(dialog, { yPercent: 100 }, { yPercent: 0, duration: DURATION.sheet, ease: "settle" });
  }
  function close() {
    const dialog = sheet.current!;
    const done = () => {
      dialog.close();
      gsap.set(dialog, { clearProps: "all" });
    };
    if (isReduced()) gsap.to(dialog, { opacity: 0, duration: DURATION.press, onComplete: done });
    else gsap.to(dialog, { yPercent: 100, duration: DURATION.small, ease: "gather", onComplete: done });
  }

  return (
    <section className="bar" aria-label="Filters and arrangement">
      {children}
      <div className="bar-labels">
        <Labels {...filtering} />
      </div>
      <button type="button" className="button bar-open" onClick={open} aria-haspopup="dialog">
        <SlidersHorizontal size={18} aria-hidden="true" />
        <span className="bar-word">Filters</span>
        {chosen > 0 && <span className="bar-chosen type-measure">{chosen}</span>}
        <Stitch />
      </button>
      <div className="bar-end">
        <div className="bar-tally">
          <p className="bar-count type-measure" role="status">
            {count}
          </p>
          {/* Below the laptop the sheet has it. */}
          {chosen > 0 && (
            <button type="button" className="button button-quiet bar-clear" aria-label="Clear filters" onClick={onClear}>
              Clear
              <Stitch />
            </button>
          )}
        </div>
        <div role="group" aria-label="Arrangement" className="switch">
          {(
            [
              ["rail", "Rail", GalleryHorizontal],
              ["wall", "Wall", LayoutGrid],
            ] as const
          ).map(([value, name, Icon]) => (
            <button key={value} type="button" className="switch-option type-interface" aria-pressed={arrangement === value} onClick={() => onArrangement(value)}>
              <Icon size={18} aria-hidden="true" />
              <span className="bar-word">{name}</span>
              <Stitch />
              <Stitch under />
            </button>
          ))}
        </div>
        <button type="button" className="button bar-pick" onClick={onPick} disabled={none}>
          <Dices size={18} aria-hidden="true" />
          <span className="bar-word">Pick for me</span>
          <Stitch />
        </button>
      </div>

      <dialog
        ref={sheet}
        className="sheet"
        aria-label="Filters"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className="sheet-body">
          <Labels {...filtering} />
          <div className="sheet-end">
            <button type="button" className="button button-quiet" onClick={onClear}>
              Clear filters
              <Stitch />
            </button>
            <button type="button" className="button" onClick={close}>
              Show {count}
              <Stitch />
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
