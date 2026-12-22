"use client";

// Alterations (PRD, FR-09 to FR-13): the six settings, each with what it is set to, its
// chalk mark and its way back, and the lock of one a theme does not let go. On a phone
// they are one at a time, behind six tabs.

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { oklchToHex } from "../../engine/colour";
import type { SettingName, Settings, Theme } from "../../engine/types";
import { Stitch } from "../stitch";
import { AccentPicker } from "./accent-picker";
import { CornerTape, DensityTape, MotionTape, Swatches, TypeLabels } from "./choices";
import { changedSettings, SETTINGS } from "./fitting";
import { ChalkMark, CrossStitch, tug } from "./marks";

export const TITLES: Record<SettingName, string> = {
  accent: "Accent",
  base: "Base tone",
  type: "Type",
  corners: "Corners",
  density: "Density",
  motion: "Motion",
};

const LISTS = { base: "baseTones", type: "types", corners: "corners", density: "densities", motion: "motions" } as const;

/** What a setting is set to, as it is said and announced. */
export function valueName(theme: Theme, settings: Settings, name: SettingName): string {
  if (name === "accent") return oklchToHex(settings.accent);
  return theme[LISTS[name]].find((option) => option.id === settings[name])!.name;
}

type Props = {
  theme: Theme;
  settings: Settings;
  /** One at a time, behind tabs, as a phone has room for. */
  tabbed: boolean;
  /** `live` while a finger or a key is still moving a value. */
  onAlter: (name: SettingName, value: string, live: boolean) => void;
  /** The end of such a movement. */
  onSettle: (name: SettingName) => void;
  onReset: (name?: SettingName) => void;
  onLocked: (name: SettingName) => void;
  /** Under the settings: what takes the fitting away. */
  children: ReactNode;
};

export function Alterations({ theme, settings, tabbed, onAlter, onSettle, onReset, onLocked, children }: Props) {
  const [tab, setTab] = useState<SettingName>("accent");
  const tabs = useRef<HTMLDivElement>(null);
  const changed = changedSettings(theme, settings);
  const tone = theme.baseTones.find((each) => each.id === settings.base)!;

  /** A try at a locked setting: it tugs, and is shown to be sewn shut, and why. */
  function refuse(name: SettingName) {
    const seam = document.querySelector(`#setting-${name} .lock-seam`);
    tug(seam);
    seam?.scrollIntoView({ block: "nearest" });
    onLocked(name);
  }

  function arrows(event: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const end = { Home: 0, End: SETTINGS.length - 1 }[event.key];
    if (by === undefined && end === undefined) return;
    event.preventDefault();
    const next = SETTINGS[end ?? (SETTINGS.indexOf(tab) + by! + SETTINGS.length) % SETTINGS.length];
    setTab(next);
    tabs.current!.querySelector<HTMLElement>(`[data-tab="${next}"]`)!.focus();
  }

  const choice = (name: Exclude<SettingName, "accent">) => ({
    value: settings[name],
    locked: !!theme.locks[name],
    onTry: () => refuse(name),
    onChange: (id: string, live: boolean) => onAlter(name, id, live),
  });

  const controls: Record<SettingName, ReactNode> = {
    accent: (
      <AccentPicker
        hex={oklchToHex(settings.accent)}
        tone={tone}
        locked={!!theme.locks.accent}
        onTry={() => refuse("accent")}
        onChange={(hex, live) => onAlter("accent", hex, live)}
        onSettle={() => onSettle("accent")}
      />
    ),
    base: <Swatches tones={theme.baseTones} accent={settings.accent} {...choice("base")} />,
    type: <TypeLabels types={theme.types} {...choice("type")} />,
    corners: <CornerTape options={theme.corners} {...choice("corners")} />,
    density: <DensityTape options={theme.densities} {...choice("density")} />,
    motion: <MotionTape options={theme.motions} {...choice("motion")} />,
  };

  return (
    <>
      <div className="alterations-head">
        <h2 className="type-heading">Alterations</h2>
        <button
          type="button"
          className="button button-quiet reset-all"
          aria-disabled={!changed.length || undefined}
          onClick={() => changed.length && onReset()}
        >
          Reset all
          <Stitch />
        </button>
        <p className="alterations-summary type-interface">{theme.summary}</p>
      </div>
      <div ref={tabs} role="tablist" aria-label="Settings" className="setting-tabs" onKeyDown={arrows}>
        {SETTINGS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`tab-${name}`}
            data-tab={name}
            className="setting-tab type-interface"
            aria-label={`${TITLES[name]}${changed.includes(name) ? ", altered" : ""}${theme.locks[name] ? ", locked" : ""}`}
            aria-selected={tab === name}
            aria-controls={`setting-${name}`}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
          >
            {name === "base" ? "Tone" : TITLES[name]}
            <ChalkMark shown={changed.includes(name)} />
            <Stitch />
            <Stitch under />
          </button>
        ))}
      </div>
      <div className="alterations-body" data-tabbed={tabbed || undefined}>
        {/* Its own box, so that a tablet's two columns grow and the body scrolls them. */}
        <div className="setting-list">
          {SETTINGS.map((name) => {
            const reason = theme.locks[name];
            return (
              <section
                key={name}
                id={`setting-${name}`}
                className="setting"
                data-setting={name}
                data-locked={reason ? "" : undefined}
                hidden={tabbed && tab !== name}
                {...(tabbed ? { role: "tabpanel", "aria-labelledby": `tab-${name}` } : { "aria-labelledby": `title-${name}` })}
              >
                <div className="setting-head">
                  <h3 id={`title-${name}`} className="type-interface">
                    {TITLES[name]}
                  </h3>
                  <span className="setting-value type-measure">{valueName(theme, settings, name)}</span>
                  <ChalkMark shown={changed.includes(name)} />
                  {changed.includes(name) && (
                    <button type="button" className="button button-quiet setting-reset" onClick={() => onReset(name)}>
                      Reset
                      <span className="sr-only"> {TITLES[name].toLowerCase()}</span>
                      <Stitch />
                    </button>
                  )}
                </div>
                {reason && (
                  <div className="lock-seam">
                    <CrossStitch />
                    <p className="lock-reason type-interface">
                      <span className="sr-only">Locked. </span>
                      <span className="lock-reason-words">{reason}</span>
                    </p>
                  </div>
                )}
                <div className="setting-held">
                  <div role={name === "accent" ? "group" : "radiogroup"} aria-labelledby={`title-${name}`} className="setting-control">
                    {controls[name]}
                  </div>
                  {reason && (
                    <span
                      className="sewn-shut"
                      aria-hidden="true"
                      // Sewn and gone: the seam is ready to answer the next try.
                      onAnimationEnd={(event) => {
                        const seam = event.currentTarget.closest("section")!.querySelector<HTMLElement>(".lock-seam")!;
                        delete seam.dataset.tug;
                      }}
                    >
                      <CrossStitch />
                      <span className="sewn-tag type-interface">Sewn shut</span>
                    </span>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      {children}
    </>
  );
}
