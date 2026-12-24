"use client";

// The dock: everything of the theme's page that is not the theme (PRD, FR-14). One capsule
// floating over the lower edge, in two rows on a tablet, a bar with two sheets on a phone.
// Hidden, it draws itself into one round button.
import { ArrowLeft, Check, ChevronDown, ChevronUp, Component, Copy, Ellipsis, FileDown, Link2, Monitor, Pause, Play, RotateCcw, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { paletteById } from "../../engine/palette";
import type { Look, Theme } from "../../engine/types";
import { Swap } from "../give";
import { useMark } from "../use-mark";
import { Pairs } from "./pairs";
import { discOf, Palettes } from "./palettes";
import { Popover } from "./popover";
import { useCapsule } from "./use-capsule";

export type View = "desktop" | "mobile";
export type Copying = { state: "ready" | "copying" | "copied"; times: number };

type Props = {
  theme: Theme;
  /** The dock came with the page, before the script ran. */
  served: boolean;
  /** What only the browser knows has been read: the dock now has its own shape. */
  ready: boolean;
  look: Look;
  isDefault: boolean;
  phone: boolean;
  view: View;
  paused: boolean;
  /** The theme has a guide to its components, and whether it is in view. */
  guide?: boolean;
  atGuide: boolean;
  hidden: boolean;
  copying: Copying;
  onLook: (look: Look, spread: boolean) => void;
  onDefault: () => void;
  onView: (view: View) => void;
  onPause: () => void;
  onGuide: () => void;
  onHide: (hidden: boolean) => void;
  onBack: (event: MouseEvent) => void;
  onCopy: () => void;
  onLink: () => void;
  onDownload: () => void;
};

/** Its place among what fades in as the capsule opens. */
const at = (place: number) => ({ "--place": place }) as CSSProperties;

const COPYING = { ready: "Copy prompt", copying: "Copying", copied: "Copied" } as const;

const VIEWS = { desktop: ["Desktop", Monitor], mobile: ["Mobile", Smartphone] } as const;

export function Dock({ theme, served, ready, look, isDefault, phone, view, paused, guide, atGuide, hidden, copying, ...on }: Props) {
  const dock = useCapsule(hidden, served, ready);
  const views = useRef<HTMLFieldSetElement>(null);
  useMark(views, "label:has(:checked)");
  const choosePalette = (palette: Look["palette"], live: boolean) => on.onLook({ ...look, palette }, !live);
  const paletteName = typeof look.palette === "string" ? paletteById(theme, look.palette).name : "your own colour";
  const palettes = <Palettes theme={theme} look={look} onChoose={choosePalette} />;

  /** A quiet control: its icon alone in the dock, its name beside it in a sheet. */
  const control = (name: string, icon: ReactNode, press: () => void, disabled = false, current = false) => (
    <button
      type="button"
      className={phone ? "row" : "quiet"}
      aria-label={name}
      data-tip={phone ? undefined : name}
      disabled={disabled}
      aria-current={current || undefined}
      onClick={press}
      // Chosen from the sheet, the sheet has done its work and closes.
      {...(phone && { popoverTarget: "more", popoverTargetAction: "hide" as const })}
    >
      {icon}
      {phone && <span aria-hidden="true">{name}</span>}
    </button>
  );
  const components = guide && control("Components", <Component size={18} strokeWidth={1.5} aria-hidden="true" />, on.onGuide, false, atGuide);
  const extras = (
    <>
      {control("Default look", <RotateCcw size={18} strokeWidth={1.5} aria-hidden="true" />, on.onDefault, isDefault)}
      {control(
        paused ? "Play" : "Pause",
        <Swap value={paused}>{(paused) => (paused ? <Play size={18} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={18} strokeWidth={1.5} aria-hidden="true" />)}</Swap>,
        on.onPause,
      )}
      {control("Copy link", <Link2 size={18} strokeWidth={1.5} aria-hidden="true" />, on.onLink)}
      {control("Download DESIGN.md", <FileDown size={18} strokeWidth={1.5} aria-hidden="true" />, on.onDownload)}
    </>
  );
  const hide = control("Hide the dock", <ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" />, () => on.onHide(true));
  const divide = <i className="divide" aria-hidden="true" />;

  return (
    <>
      <div ref={dock} className="dock" role="group" aria-label="Theme dock" data-dock="" data-over="" data-served={served || undefined} data-hidden={hidden || undefined}>
        <div className="capsule" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="dock-row" inert={hidden}>
          <div className="part" style={at(0)}>
            <Link href="/" className="quiet" aria-label="Back to the gallery" data-tip="Back to the gallery" onClick={on.onBack}>
              <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </Link>
            {!phone && <span className="dock-name">{theme.name}</span>}
          </div>
          {!phone && divide}
          <div className="part part-palette" style={at(1)}>
            {phone ? (
              <button type="button" className="quiet" popoverTarget="palette" aria-label={`Palette: ${paletteName}`}>
                <span className="disc-mark" style={discOf(theme, look.palette)} />
              </button>
            ) : (
              palettes
            )}
          </div>
          {!phone && divide}
          <div className="part" style={at(2)}>
            <Pairs theme={theme} look={look} onChoose={(pair) => on.onLook({ ...look, pair }, true)} />
          </div>
          {!phone && (
            <>
              <i className="row-break" aria-hidden="true" />
              <i className="divide divide-wide" aria-hidden="true" />
              <fieldset ref={views} className="part views" style={at(3)}>
                <legend className="sr-only">View</legend>
                <i className="choice-mark" aria-hidden="true" />
                {(Object.keys(VIEWS) as View[]).map((value) => {
                  const [name, Icon] = VIEWS[value];
                  return (
                    <label key={value} className="view" data-tip={name}>
                      <input type="radio" name="view" value={value} aria-label={name} checked={view === value} onChange={() => on.onView(value)} />
                      <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                    </label>
                  );
                })}
              </fieldset>
              {divide}
              {components && (
                <>
                  <div className="part part-guide" style={at(4)}>
                    {components}
                  </div>
                  {divide}
                </>
              )}
              <div className="part part-extras" style={at(4)}>
                {extras}
              </div>
              {divide}
            </>
          )}
          <div className="part part-copy" style={at(5)}>
            <button type="button" className="copy" data-state={copying.state} onClick={on.onCopy}>
              <Swap value={copying.state === "copied"} className="copy-icon">
                {(copied) => (copied ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : <Copy size={16} strokeWidth={1.75} aria-hidden="true" />)}
              </Swap>
              <Swap value={copying.state}>{(state) => COPYING[state]}</Swap>
              {/* The light of the theme runs once around the button; a new copy runs it again. */}
              {copying.state === "copied" && <i key={copying.times} className="ring" aria-hidden="true" />}
            </button>
          </div>
          <div className="part part-last" style={at(6)}>
            {phone ? (
              <button type="button" className="quiet" popoverTarget="more" aria-label="More">
                <Ellipsis size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : (
              hide
            )}
          </div>
        </div>
      </div>
      {phone && (
        <>
          <Popover id="palette" label="Palette" width={320}>
            {palettes}
          </Popover>
          <Popover id="more" label="More" width={320}>
            {components}
            {extras}
            {hide}
          </Popover>
        </>
      )}
      <button type="button" className="show" data-shown={hidden || undefined} aria-label="Show the dock" data-tip="Show the dock (H)" onClick={() => on.onHide(false)}>
        <ChevronUp size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </>
  );
}
