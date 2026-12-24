"use client";

// Five palettes of the theme and one from the visitor's own colour, each a disc of three
// parts: ground, ink, accent.
import { Plus } from "lucide-react";
import { useRef, type CSSProperties } from "react";
import { formatOklch, type Oklch } from "../../engine/colour";
import { coloursOf } from "../../engine/palette";
import type { Look, Theme } from "../../engine/types";
import { useMark } from "../use-mark";
import { OwnColour } from "./own-colour";
import { Popover } from "./popover";

export function discOf(theme: Theme, choice: Look["palette"]): CSSProperties {
  const { colours } = coloursOf(theme, choice);
  const [ground, ink, accent] = (["ground", "ink", "accent"] as const).map((name) => formatOklch(colours[name]));
  // Named, not painted: the styles draw the disc, and take it from one colour to the next.
  return { "--disc-ink": ink, "--disc-accent": accent, "--disc-ground": ground } as CSSProperties;
}

type Props = { theme: Theme; look: Look; onChoose: (palette: Look["palette"], live: boolean) => void };

export function Palettes({ theme, look, onChoose }: Props) {
  const own = typeof look.palette === "string" ? undefined : look.palette.own;
  const start: Oklch = own ?? coloursOf(theme, look.palette).colours.accent;
  const group = useRef<HTMLFieldSetElement>(null);
  useMark(group, ":scope > label:has(:checked), :scope > .disc-own[data-on]");
  return (
    <fieldset ref={group} className="palettes">
      <legend className="sr-only">Palette</legend>
      <i className="choice-mark" aria-hidden="true" />
      {theme.palettes.map((palette) => (
        <label key={palette.id} className="disc" data-tip={palette.name}>
          <input type="radio" name="palette" value={palette.id} aria-label={palette.name} checked={look.palette === palette.id} onChange={() => onChoose(palette.id, false)} />
          <span style={discOf(theme, palette.id)} />
        </label>
      ))}
      <button type="button" className="disc disc-own" data-tip="Your own colour" aria-label="Your own colour" data-on={own ? "" : undefined} popoverTarget="own-colour">
        <span style={own ? discOf(theme, { own }) : undefined}>
          <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
        </span>
      </button>
      <Popover id="own-colour" label="Your own colour" width={280}>
        <OwnColour value={start} onChange={(colour, live) => onChoose({ own: colour }, live)} />
      </Popover>
    </fieldset>
  );
}
