"use client";

// The dock: everything of the theme's page that is not the theme (PRD, FR-14). One body
// floating over the lower edge, in one row on a laptop and a phone lying on its side, in two
// on a tablet and an upright phone, where palettes and pairs open as sheets. Closed, the body
// draws together where it stands into a capsule.
import { ArrowLeft, Check, ChevronDown, ChevronUp, Component, Copy, FileDown, Pause, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { paletteById } from "../../engine/palette";
import type { Look, Theme } from "../../engine/types";
import { Swap } from "../give";
import { Pairs } from "./pairs";
import { discOf, Palettes } from "./palettes";
import { Popover } from "./popover";
import { useCapsule } from "./use-capsule";

/** `wide`: the palettes stand in the dock. `upright` and `lying`: a phone's controls. */
export type Shape = "wide" | "upright" | "lying";
export type Copying = { state: "ready" | "copying" | "copied"; times: number };

type Props = {
  theme: Theme;
  /** The dock came with the page, before the script ran. */
  served: boolean;
  /** What only the browser knows has been read: the dock now has its own shape. */
  ready: boolean;
  look: Look;
  isDefault: boolean;
  shape: Shape;
  paused: boolean;
  /** The theme has a guide to its components, and whether it is in view. */
  guide?: boolean;
  atGuide: boolean;
  hidden: boolean;
  copying: Copying;
  onLook: (look: Look, spread: boolean) => void;
  onDefault: () => void;
  onPause: () => void;
  onGuide: () => void;
  onHide: (hidden: boolean) => void;
  onBack: (event: MouseEvent) => void;
  onCopy: () => void;
  onDownload: () => void;
};

const COPYING = { ready: "Copy prompt", copying: "Copying", copied: "Copied" } as const;

export function Dock({ theme, served, ready, look, isDefault, shape, paused, guide, atGuide, hidden, copying, ...on }: Props) {
  const dock = useCapsule(hidden, served, ready);
  const choosePalette = (palette: Look["palette"], live: boolean) => on.onLook({ ...look, palette }, !live);
  const paletteName = typeof look.palette === "string" ? paletteById(theme, look.palette).name : "your own colour";
  const palettes = <Palettes theme={theme} look={look} onChoose={choosePalette} />;
  const compact = shape !== "wide";

  /** A quiet control: its icon alone, its name on pointing and on focus. */
  const control = (name: string, icon: ReactNode, press: () => void, disabled = false, current = false) => (
    <button type="button" className="quiet" aria-label={name} data-tip={name} data-item="" disabled={disabled} aria-current={current || undefined} onClick={press}>
      {icon}
    </button>
  );
  const divide = <i className="divide" data-item="" aria-hidden="true" />;

  /** A pressed control's name has been read: it stays away until the pointer has left and come
      again, or it would lie over the theme while the hand rests. A key's press is not counted. */
  const told = (event: MouseEvent) => {
    const tip = event.detail && (event.target as Element).closest("[data-tip]");
    if (!tip) return;
    tip.setAttribute("data-told", "");
    tip.addEventListener("pointerleave", () => tip.removeAttribute("data-told"), { once: true });
  };

  // Keyed: upright they change places, and each must stay itself as it moves.
  const close = (
    <div key="close" className="part part-last">
      {control("Close the dock", <ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" />, () => on.onHide(true))}
    </div>
  );
  const actions = (
    <div key="actions" className="part part-actions">
      <button type="button" className="action copy" data-item="" data-state={copying.state} onClick={on.onCopy}>
        <Swap value={copying.state === "copied"} className="copy-icon">
          {(copied) => (copied ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : <Copy size={16} strokeWidth={1.75} aria-hidden="true" />)}
        </Swap>
        <Swap value={copying.state}>{(state) => COPYING[state]}</Swap>
        {/* The light of the theme runs once around the button; a new copy runs it again. */}
        {copying.state === "copied" && <i key={copying.times} className="ring" aria-hidden="true" />}
      </button>
      <button type="button" className="action file" aria-label="Download DESIGN.md" data-item="" onClick={on.onDownload}>
        <FileDown size={16} strokeWidth={1.75} aria-hidden="true" />
        DESIGN.md
      </button>
    </div>
  );

  return (
    <>
      <div ref={dock} className="dock" role="group" aria-label="Theme dock" data-dock="" data-over="" data-served={served || undefined} data-hidden={hidden || undefined} onClick={told}>
        <i className="capsule" aria-hidden="true" />
        <div className="dock-row" inert={hidden}>
          <div className="part">
            <Link href="/" className="quiet" aria-label="Back to the gallery" data-tip="Back to the gallery" data-item="" onClick={on.onBack}>
              <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </Link>
            <span className="dock-name" data-item="">
              {theme.name}
            </span>
          </div>
          {divide}
          <div className="part part-palette" data-item="">
            {/* Both stand in the page as it is served, and the styles show the one this window has. */}
            <button type="button" className="quiet palette-button" popoverTarget="palette" aria-label={`Palette: ${paletteName}`}>
              <span className="disc-mark" style={discOf(theme, look.palette)} />
            </button>
            {!compact && palettes}
          </div>
          {divide}
          <div className="part" data-item="">
            <Pairs theme={theme} look={look} onChoose={(pair) => on.onLook({ ...look, pair }, true)} />
          </div>
          <i className="row-break" aria-hidden="true" />
          <i className="divide divide-wide" data-item="" aria-hidden="true" />
          <div className="part part-tools">
            {guide && control("Components", <Component size={18} strokeWidth={1.5} aria-hidden="true" />, on.onGuide, false, atGuide)}
            {control("Default look", <RotateCcw size={18} strokeWidth={1.5} aria-hidden="true" />, on.onDefault, isDefault)}
            {control(
              paused ? "Play" : "Pause",
              <Swap value={paused}>{(paused) => (paused ? <Play size={18} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={18} strokeWidth={1.5} aria-hidden="true" />)}</Swap>,
              on.onPause,
            )}
          </div>
          {divide}
          {/* Upright, the two actions have the lower row to themselves. */}
          {shape === "upright" ? [close, actions] : [actions, <i key="rule" className="divide" data-item="" aria-hidden="true" />, close]}
        </div>
        <button type="button" className="show" inert={!hidden} aria-label="Open the dock" data-tip="Open the dock (H)" onClick={() => on.onHide(false)}>
          <span className="disc-mark" style={discOf(theme, look.palette)} />
          <ChevronUp size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      {compact && (
        <Popover id="palette" label="Palette" width={320}>
          {palettes}
        </Popover>
      )}
    </>
  );
}
