"use client";

// The five pairs of typefaces: the theme's name set in each, and both faces named.
import { useRef } from "react";
import { pairById } from "../../engine/resolve";
import type { Look, Theme } from "../../engine/types";
import { useMark } from "../use-mark";
import { Popover } from "./popover";

export function Pairs({ theme, look, onChoose }: { theme: Theme; look: Look; onChoose: (pair: string) => void }) {
  const chosen = pairById(theme, look.pair);
  const group = useRef<HTMLFieldSetElement>(null);
  useMark(group, ":scope > label:has(:checked)");
  return (
    <>
      <button type="button" className="quiet pair-button" popoverTarget="pairs" aria-label={`Type: ${chosen.name}`} data-tip={`Type: ${chosen.name}`}>
        <span aria-hidden="true" style={{ fontFamily: chosen.tokens["font-display"] }}>
          Aa
        </span>
      </button>
      <Popover id="pairs" label="Typefaces" width={320}>
        <fieldset ref={group} className="pairs">
          <legend className="sr-only">Typefaces</legend>
          <i className="choice-mark" aria-hidden="true" />
          {theme.pairs.map((pair) => {
            const faces = pair.heading === pair.text ? pair.heading : `${pair.heading} and ${pair.text}`;
            return (
              <label key={pair.id} className="pair">
                <input type="radio" name="pair" value={pair.id} aria-label={`${pair.name}, ${faces}`} checked={chosen.id === pair.id} onChange={() => onChoose(pair.id)} />
                <span className="pair-name" style={{ fontFamily: pair.tokens["font-display"], fontWeight: pair.tokens["weight-display"] }}>
                  {theme.name}
                </span>
                <span className="pair-faces" style={{ fontFamily: pair.tokens["font-body"] }}>
                  {faces}
                </span>
              </label>
            );
          })}
        </fieldset>
      </Popover>
    </>
  );
}
