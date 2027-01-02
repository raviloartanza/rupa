"use client";

// The dock: everything of the theme's page that is not the theme (PRD, FR-14). One body
// floating over the lower edge, in one row on a laptop and a phone lying on its side, in two
// on a tablet and an upright phone, where palettes and pairs open as sheets. The theme's two
// pages are two icons, with one mark under the one in view; a finger, which cannot point at an
// icon for its name, is told it after the press. On an upright phone the dock draws together
// while the page is used, to the icon of that page and the main action. Closed, the body draws
// together where it stands into a capsule.
import { ArrowLeft, BookOpen, ChevronDown, RotateCcw, SquareMousePointer } from "lucide-react";
import Link from "next/link";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { PAGE_WORDS, themeAddress, type Page } from "../../engine/pages";
import { paletteById } from "../../engine/palette";
import type { Look, Theme } from "../../engine/types";
import { CURVE, DURATION } from "../../motion/names";
import { Swap } from "../give";
import { CopySign, PlayPause } from "../icon";
import { Pairs } from "./pairs";
import { discOf, Palettes } from "./palettes";
import { Popover } from "../popover";
import { dropTip } from "../tip";
import { useMark } from "../use-mark";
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
  /** The theme's pages, the one of the address, and the one the frame is on or going to. */
  pages: Page[];
  page: Page;
  framed: Page;
  /** Drawn together while the page is used. */
  slim: boolean;
  hidden: boolean;
  copying: Copying;
  onLook: (look: Look, spread: boolean) => void;
  onDefault: () => void;
  onPause: () => void;
  onPage: (page: Page) => void;
  /** A page's icon was pressed by a finger: its name is to be said. */
  onName: (name: string) => void;
  onHide: (hidden: boolean) => void;
  onBack: (event: MouseEvent) => void;
  onCopy: () => void;
};

const COPYING = { ready: "Copy prompt", copying: "Copying", copied: "Copied" } as const;
/** The mark goes with the pages, as long and as they do (DESIGN.md, Theme page). */
const WITH_THE_PAGES = { duration: DURATION.dive, curve: CURVE.travel };

export function Dock({ theme, served, ready, look, isDefault, shape, paused, pages, page, framed, slim, hidden, copying, ...on }: Props) {
  const dock = useCapsule(hidden, served, ready);
  const words = useRef<HTMLElement>(null);
  useMark(words, ":scope > [aria-current]", WITH_THE_PAGES);
  /** The press under way is a finger's (or a pen's), which gets no name by pointing. */
  const touched = useRef(false);
  const choosePalette = (palette: Look["palette"], live: boolean) => on.onLook({ ...look, palette }, !live);
  const paletteName = typeof look.palette === "string" ? paletteById(theme, look.palette).name : "your own colour";
  const palettes = <Palettes theme={theme} look={look} onChoose={choosePalette} />;
  const compact = shape !== "wide";

  /** A quiet control: its icon alone, its name on pointing and on focus. */
  const control = (name: string, icon: ReactNode, press: () => void, disabled = false) => (
    <button type="button" className="quiet" aria-label={name} data-tip={name} data-item="" disabled={disabled} onClick={press}>
      {icon}
    </button>
  );
  // Real links, so that a page can be opened beside this one. The mark lies under the page the
  // frame is on or going to; under the icon of a page still being built a line fills
  // (theme-page.css).
  const nav = pages.length > 1 && (
    <nav ref={words} className="part part-pages" aria-label="Pages of the theme" data-item="">
      <i className="choice-mark" aria-hidden="true" />
      {pages.map((name) => (
        <a
          key={name}
          className="quiet page-icon"
          href={themeAddress(theme.slug, name)}
          aria-label={PAGE_WORDS[name]}
          data-tip={PAGE_WORDS[name]}
          aria-current={name === framed ? "page" : undefined}
          data-waiting={(name === page && page !== framed) || undefined}
          onPointerDown={(event) => (touched.current = event.pointerType !== "mouse")}
          onClick={(event) => {
            const finger = touched.current;
            touched.current = false;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
            event.preventDefault();
            if (finger && compact) on.onName(PAGE_WORDS[name]);
            // Drawn together, the dock shows the page in view alone: its icon opens it again.
            on.onPage(slim ? page : name);
          }}
        >
          {name === "landing" ? <SquareMousePointer /> : <BookOpen />}
          <i className="page-waits" aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
  const divide = <i className="divide" data-item="" aria-hidden="true" />;

  // Keyed: upright they change places, and each must stay itself as it moves.
  const close = (
    <div key="close" className="part part-last">
      {control("Close the dock", <ChevronDown />, () => on.onHide(true))}
    </div>
  );
  const actions = (
    <div key="actions" className="part part-actions">
      <button type="button" className="action copy" data-item="" data-state={copying.state} onClick={on.onCopy}>
        <CopySign copied={copying.state === "copied"} />
        <Swap value={copying.state}>{(state) => COPYING[state]}</Swap>
        {/* The light of the theme runs once around the button; a new copy runs it again. */}
        {copying.state === "copied" && <i key={copying.times} className="ring" aria-hidden="true" />}
      </button>
    </div>
  );

  return (
    <>
      <div ref={dock} className="dock" role="group" aria-label="Theme dock" data-dock="" data-over="" data-served={served || undefined} data-hidden={hidden || undefined} data-slim={slim || undefined} onClick={dropTip}>
        <i className="capsule" aria-hidden="true" />
        <div className="dock-row" inert={hidden}>
          <div className="part">
            <Link href="/" className="quiet" aria-label="Back to the gallery" data-tip="Back to the gallery" data-item="" onClick={on.onBack}>
              <ArrowLeft />
            </Link>
            <span className="dock-name" data-item="">
              {theme.name}
            </span>
          </div>
          {nav && divide}
          {nav}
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
            {control("Default look", <RotateCcw />, on.onDefault, isDefault)}
            {control(
              paused ? "Play" : "Pause",
              <PlayPause paused={paused} />,
              on.onPause,
            )}
          </div>
          {divide}
          {/* Upright, the one main action has the lower row to itself. */}
          {shape === "upright" ? [close, actions] : [actions, <i key="rule" className="divide" data-item="" aria-hidden="true" />, close]}
        </div>
        <button type="button" className="show" inert={!hidden} aria-label="Open the dock" data-tip="Open the dock (H)" onClick={() => on.onHide(false)}>
          <span className="disc-mark" style={discOf(theme, look.palette)} />
          {/* It turns over, to point the way the dock opens (theme-page.css). */}
          <ChevronDown />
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
