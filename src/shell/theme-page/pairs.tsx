"use client";

// The five pairs of typefaces: the theme's name set in each, and both faces named.
import { useEffect, useRef, useState } from "react";
import { pairById } from "../../engine/resolve";
import type { Look, Pair, Theme } from "../../engine/types";
import { Swap } from "../give";
import { useMark } from "../use-mark";
import { Popover } from "../popover";

/** A pair's two typefaces, fetched: nothing is shown in them before. Where they cannot be
    had, what there is will do. */
const face = (theme: Theme, pair: Pair) =>
  Promise.all([
    document.fonts.load(`${pair.tokens["weight-display"]} 16px ${pair.tokens["font-display"].split(",")[0]}`, theme.name),
    document.fonts.load(`16px ${pair.tokens["font-body"].split(",")[0]}`, `${pair.heading} ${pair.text}`),
  ]).then(
    () => {},
    () => {},
  );

export function Pairs({ theme, look, onChoose }: { theme: Theme; look: Look; onChoose: (pair: string) => void }) {
  const chosen = pairById(theme, look.pair);
  const group = useRef<HTMLFieldSetElement>(null);
  useMark(group, ":scope > label:has(:checked)");
  // The button's letters give way once the pair's typeface is here.
  const [shown, setShown] = useState(chosen.id);
  useEffect(() => {
    let wanted = true;
    void face(theme, chosen).then(() => wanted && setShown(chosen.id));
    return () => {
      wanted = false;
    };
  }, [theme, chosen]);
  // The names in the list are fetched as it is about to be opened, and shown once they can be.
  const [faced, setFaced] = useState(false);
  const fetchNames = () => void Promise.all(theme.pairs.map((pair) => face(theme, pair))).then(() => setFaced(true));
  return (
    <>
      <button
        type="button"
        className="quiet pair-button"
        popoverTarget="pairs"
        aria-label={`Type: ${chosen.name}`}
        data-tip={`Type: ${chosen.name}`}
        onPointerEnter={fetchNames}
        onPointerDown={fetchNames}
        onFocus={fetchNames}
        onClick={fetchNames}
      >
        <Swap value={shown}>
          {(id) => (
            <span aria-hidden="true" style={{ fontFamily: pairById(theme, id).tokens["font-display"] }}>
              Aa
            </span>
          )}
        </Swap>
      </button>
      <Popover id="pairs" label="Typefaces" width={320}>
        <fieldset ref={group} className="pairs" data-faced={faced || undefined}>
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
