"use client";

// The accent picker (DESIGN.md, Interface Components): a chalk block, which is a field of
// lightness and chroma, a hue strip, and a field for the digits. Under them, what the
// engine makes of the colour, with the contrast it measured (FR-12).

import { Check } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { accentTokens } from "../../engine/accent";
import { contrast, formatOklch, hexToOklch, parseOklch } from "../../engine/colour";
import type { BaseTone } from "../../engine/types";
import { Stitch } from "../stitch";
import { fromField, mostChroma, readHex, toField } from "./colour-field";

const WIDE = 64;
const HIGH = 40;

/** Paints the field of one hue: every point its own colour, scaled up smooth by CSS. */
function paint(canvas: HTMLCanvasElement, hue: number) {
  const context = canvas.getContext("2d")!;
  const picture = context.createImageData(WIDE, HIGH);
  for (let row = 0; row < HIGH; row++) {
    const y = row / (HIGH - 1);
    const most = mostChroma(1 - y, hue);
    for (let column = 0; column < WIDE; column++) {
      const hex = fromField(column / (WIDE - 1), y, hue, most);
      const at = (row * WIDE + column) * 4;
      for (let channel = 0; channel < 3; channel++) picture.data[at + channel] = parseInt(hex.slice(1 + channel * 2, 3 + channel * 2), 16);
      picture.data[at + 3] = 255;
    }
  }
  context.putImageData(picture, 0, 0);
}

type Props = {
  /** `#rrggbb` of the fitting. */
  hex: string;
  tone: BaseTone;
  locked: boolean;
  onTry: () => void;
  /** `live` while a finger or a key is still moving it: the change is then direct. */
  onChange: (hex: string, live: boolean) => void;
  /** The end of such a movement. */
  onSettle: () => void;
};

export function AccentPicker({ hex, tone, locked, onTry, onChange, onSettle }: Props) {
  // Where the knob stands. A grey has no hue and white no chroma, so the point is kept
  // here and only taken from the colour when the colour is changed from elsewhere.
  const [point, setPoint] = useState(() => toField(hex));
  const [made, setMade] = useState(hex);
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef<{ x: number; y: number; dragging: boolean } | null>(null);

  if (made !== hex) {
    setMade(hex);
    setPoint(toField(hex));
    setDraft(null);
    setWrong(false);
  }

  const hue = Math.round(point.h);
  // The field is thousands of colours to work out: in a task of its own, not in the one that
  // draws the room.
  useEffect(() => {
    const next = requestAnimationFrame(() => paint(canvas.current!, hue));
    return () => cancelAnimationFrame(next);
  }, [hue]);

  function put(next: { x: number; y: number; h: number }, live: boolean) {
    if (locked) return onTry();
    const colour = fromField(next.x, next.y, next.h);
    setPoint(next);
    setMade(colour);
    setDraft(null);
    setWrong(false);
    onChange(colour, live);
  }

  function at(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (value: number) => Math.min(Math.max(value, 0), 1);
    return { x: share((event.clientX - box.left) / box.width), y: share((event.clientY - box.top) / box.height), h: point.h };
  }

  function keys(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.1 : 0.02;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!by) return;
    event.preventDefault();
    const share = (value: number) => Math.min(Math.max(value, 0), 1);
    put({ x: share(point.x + by[0]), y: share(point.y + by[1]), h: point.h }, true);
  }

  function commit(text: string) {
    const colour = readHex(text);
    if (!colour) return setWrong(true);
    if (locked) return onTry();
    setDraft(null);
    setWrong(false);
    setPoint(toField(colour));
    setMade(colour);
    onChange(colour, false);
  }

  // What the engine makes of it on the tone in wear, and the contrast it measured.
  const made_of = accentTokens(hexToOklch(hex), tone);
  const fill = made_of["color-accent"];
  const on = made_of["color-on-accent"];
  const text = made_of["color-accent-text"];
  const ground = formatOklch(tone.colours.ground);
  const ratio = (a: string, b: string) => `${contrast(parseOklch(a), parseOklch(b)).toFixed(1)}:1`;

  return (
    <div className="accent">
      <div
        className="field"
        role="slider"
        tabIndex={0}
        aria-label="Accent lightness and chroma. Arrow keys move both."
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((1 - point.y) * 100)}
        aria-valuetext={`Lightness ${Math.round((1 - point.y) * 100)}%, chroma ${Math.round(point.x * 100)}% of the most`}
        aria-disabled={locked || undefined}
        onKeyDown={keys}
        onKeyUp={(event) => event.key.startsWith("Arrow") && !locked && onSettle()}
        onPointerDown={(event) => {
          if (locked) return onTry();
          event.currentTarget.setPointerCapture(event.pointerId);
          grip.current = { x: event.clientX, y: event.clientY, dragging: false };
          setPoint(at(event));
        }}
        onPointerMove={(event) => {
          const held = grip.current;
          if (!held) return;
          held.dragging ||= Math.hypot(event.clientX - held.x, event.clientY - held.y) > 4;
          if (held.dragging) put(at(event), true);
        }}
        onPointerUp={(event) => {
          const held = grip.current;
          grip.current = null;
          if (!held) return;
          if (held.dragging) onSettle();
          else put(at(event), false);
        }}
        onPointerCancel={() => {
          grip.current = null;
          onSettle();
        }}
      >
        <canvas ref={canvas} width={WIDE} height={HIGH} />
        <span className="field-knob" style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%`, background: hex }} />
        <Stitch />
      </div>
      <label className="hue">
        <span className="sr-only">Accent hue</span>
        <input
          type="range"
          min={0}
          max={360}
          value={hue}
          aria-disabled={locked || undefined}
          onChange={(event) => put({ ...point, h: Number(event.target.value) }, true)}
          onPointerUp={() => !locked && onSettle()}
          onKeyUp={() => !locked && onSettle()}
        />
        <Stitch />
      </label>
      <div className="hex-row">
        <span className="hex-chip" style={{ background: hex }} aria-hidden="true" />
        <label className="hex">
          <span className="sr-only">Accent as hex digits</span>
          <input
            type="text"
            className="type-measure"
            value={draft ?? hex}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            maxLength={9}
            readOnly={locked}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? "hex-wrong" : undefined}
            onClick={() => locked && onTry()}
            onChange={(event) => {
              setDraft(event.target.value);
              setWrong(false);
              // Six digits are a whole colour; three wait for Enter, as more may follow.
              if (/^#?[0-9a-f]{6}$/i.test(event.target.value.trim())) commit(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit(event.currentTarget.value);
              if (event.key === "Escape") {
                setDraft(null);
                setWrong(false);
              }
            }}
            onBlur={(event) => draft !== null && commit(event.currentTarget.value)}
          />
          <Stitch />
        </label>
        <span className="specimen" style={{ background: ground }} aria-hidden="true">
          <span className="specimen-button" style={{ background: fill, color: on }}>
            Button
          </span>
          <span className="specimen-link" style={{ color: text }}>
            Link
          </span>
        </span>
      </div>
      {wrong ? (
        <p id="hex-wrong" className="hex-wrong type-interface">
          Six hex digits, like #e8703a.
        </p>
      ) : (
        // The engine holds every accent readable (FR-12); the figures are there to be asked for.
        <details className="readable">
          <summary className="type-interface">
            <Check size={16} aria-hidden="true" />
            Your accent stays readable
            <span className="readable-more">Figures</span>
            <Stitch />
          </summary>
          <p className="type-measure">
            Words on the button {ratio(on, fill)}, the accent as text {ratio(text, ground)}. 4.5:1 is the least that reads well.
          </p>
        </details>
      )}
    </div>
  );
}
