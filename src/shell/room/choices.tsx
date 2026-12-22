"use client";

// The five settings chosen by name (DESIGN.md, Interface Components): folded squares of
// cloth, sewn labels, and tape sliders. Each shows what it does, drawn from the theme's
// own values. They are the browser's radios, so arrow keys and screen readers know them.

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { accentTokens } from "../../engine/accent";
import { formatOklch, type Oklch } from "../../engine/colour";
import type { BaseTone, Option, TypeOption } from "../../engine/types";
import { Stitch } from "../stitch";

type Choice = {
  /** The id in wear. */
  value: string;
  locked: boolean;
  onTry: () => void;
  /** `live` while a finger is still sliding along the tape. */
  onChange: (id: string, live: boolean) => void;
};

function Radio({ name, option, value, locked, onTry, onChange }: Choice & { name: string; option: string }) {
  return (
    <input
      type="radio"
      name={name}
      value={option}
      checked={value === option}
      aria-disabled={locked || undefined}
      onClick={() => locked && onTry()}
      onChange={() => (locked ? onTry() : onChange(option, false))}
    />
  );
}

/** Base tone: a square of the tone's cloth, its corner folded, wearing the accent. */
export function Swatches({ tones, accent, ...choice }: Choice & { tones: BaseTone[]; accent: Oklch }) {
  return (
    <div className="swatches">
      {tones.map((tone) => {
        const worn = accentTokens(accent, tone);
        const style = {
          "--cloth": formatOklch(tone.colours.ground),
          "--fold": formatOklch(tone.colours.sunken),
          "--face": formatOklch(tone.colours.surface),
          "--word": formatOklch(tone.colours.ink),
          "--hem": formatOklch(tone.colours.edge),
          "--dye": worn["color-accent"],
        } as CSSProperties;
        return (
          <label key={tone.id} className="swatch" style={style}>
            <Radio name="setting-base" option={tone.id} {...choice} />
            <span className="swatch-cloth" aria-hidden="true">
              <span className="swatch-face">
                Aa
                <span className="swatch-dye" />
              </span>
              <span className="swatch-fold" />
            </span>
            <span className="swatch-name type-interface">
              {tone.name}
              <span className="sr-only">, {tone.tone}</span>
              <Stitch under />
            </span>
            <Stitch />
          </label>
        );
      })}
    </div>
  );
}

/** Type: a label sewn on for each pair, set in the pair itself. */
export function TypeLabels({ types, ...choice }: Choice & { types: TypeOption[] }) {
  return (
    <div className="sewn-labels">
      {types.map((type) => (
        <label key={type.id} className="sewn">
          <Radio name="setting-type" option={type.id} {...choice} />
          <span
            className="sewn-name"
            style={{
              fontFamily: type.tokens["font-display"],
              fontWeight: type.tokens["weight-display"],
              letterSpacing: type.tokens["tracking-display"],
            }}
          >
            {type.name}
          </span>
          <span className="sewn-pair" style={{ fontFamily: type.tokens["font-body"], fontWeight: type.tokens["weight-body"] }}>
            {type.families.join(" + ")}
          </span>
          <Stitch />
          <Stitch under />
        </label>
      ))}
    </div>
  );
}

/** A tape measure with a stop for each option; a clip slides to the one in wear. */
function Tape({ name, options, preview, ...choice }: Choice & { name: string; options: Option[]; preview: (option: Option) => ReactNode }) {
  const grip = useRef<{ x: number; sliding: boolean } | null>(null);
  const at = Math.max(
    options.findIndex((option) => option.id === choice.value),
    0,
  );

  function under(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const i = Math.floor(((event.clientX - box.left) / box.width) * options.length);
    return options[Math.min(Math.max(i, 0), options.length - 1)].id;
  }
  function letGo() {
    const slid = grip.current?.sliding;
    grip.current = null;
    return slid;
  }

  return (
    <div
      className="tape-stops"
      style={{ "--stops": options.length, "--at": at } as CSSProperties}
      // Slid along, the stop under the finger is worn at once; a press alone is the radio's.
      onPointerDown={(event) => {
        if (!choice.locked) grip.current = { x: event.clientX, sliding: false };
      }}
      onPointerMove={(event) => {
        const held = grip.current;
        if (!held) return;
        if (!held.sliding && Math.abs(event.clientX - held.x) > 8) {
          held.sliding = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (held.sliding) {
          const id = under(event);
          if (id !== choice.value) choice.onChange(id, true);
        }
      }}
      onPointerUp={() => void letGo()}
      onPointerCancel={() => void letGo()}
      onLostPointerCapture={() => void letGo()}
    >
      <span className="tape-ticks" aria-hidden="true" />
      <span className="tape-marker" aria-hidden="true" />
      {options.map((option) => (
        <label key={option.id} className="stop">
          <Radio name={name} option={option.id} {...choice} />
          <span className="stop-preview" aria-hidden="true">
            {preview(option)}
          </span>
          <span className="stop-name type-interface">{option.name}</span>
          <Stitch />
        </label>
      ))}
    </div>
  );
}

/** Corners: one corner of a card, cut as the option cuts it. */
export function CornerTape({ options, ...choice }: Choice & { options: Option[] }) {
  return (
    <Tape
      name="setting-corners"
      options={options}
      {...choice}
      preview={(option) => <span className="corner" style={{ borderTopLeftRadius: `calc(${option.tokens["radius-card"]} * 0.6)` }} />}
    />
  );
}

/** Density: three lines in a box, as far apart as the option sets them. */
export function DensityTape({ options, ...choice }: Choice & { options: Option[] }) {
  return (
    <Tape
      name="setting-density"
      options={options}
      {...choice}
      preview={(option) => (
        <span
          className="lines-preview"
          style={{ gap: `calc(${option.tokens["space-lg"]} * 0.25)`, padding: `calc(${option.tokens["space-sm"]} * 0.375) 0` }}
        >
          <i />
          <i />
          <i />
        </span>
      )}
    />
  );
}

/** Motion: a button's width of travel, run once with the option's own time and curve. */
export function MotionTape({ options, ...choice }: Choice & { options: Option[] }) {
  return (
    <Tape
      name="setting-motion"
      options={options}
      {...choice}
      preview={(option) => (
        <span className="run">
          <span
            className="run-piece"
            style={{ animationDuration: option.tokens["duration-move"], animationTimingFunction: option.tokens["ease-spring"] }}
          />
          <span className="run-time type-measure">{option.tokens["duration-move"]}</span>
        </span>
      )}
    />
  );
}
