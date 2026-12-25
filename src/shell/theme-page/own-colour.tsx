"use client";

// The visitor's own colour (PRD, FR-15): a field of lightness and strength for one hue, a
// strip of hues, and the six digits. Every drag has a typed or a keyboard way too.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { hexToOklch, oklchToHex, type Oklch } from "../../engine/colour";
import { fromHex } from "../../engine/look";

/** The lightness at the top and the foot of the field, and the strength at its right edge. */
const [LIGHT, DARK, STRONG] = [0.96, 0.24, 0.32];
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** `live` while a finger or a pointer is dragging: the theme then follows at once. */
type Props = { value: Oklch; onChange: (colour: Oklch, live: boolean) => void };

export function OwnColour({ value, onChange }: Props) {
  const hex = oklchToHex(value);
  // The field keeps its own lightness, strength, and hue: a grey has no hue to read back.
  const [state, setState] = useState({ hex, at: value });
  if (state.hex !== hex) setState({ hex, at: value });
  const [lightness, strength, hue] = state.at;
  const [typed, setTyped] = useState<string>();
  const [wrong, setWrong] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const field = canvas.current;
    const context = field?.getContext("2d");
    if (!field || !context) return;
    const paint = () => {
      const { width, height } = field;
      const picture = context.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const rgb = parseInt(oklchToHex([LIGHT - (y / (height - 1)) * (LIGHT - DARK), (x / (width - 1)) * STRONG, hue]).slice(1), 16);
          picture.data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], (y * width + x) * 4);
        }
      }
      context.putImageData(picture, 0, 0);
    };
    // A colour a pixel is long on a phone: not before the menu shows the field.
    const menu = field.closest("[popover]");
    if (!menu || menu.matches(":popover-open")) return paint();
    const opening = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") paint();
    };
    menu.addEventListener("beforetoggle", opening);
    return () => menu.removeEventListener("beforetoggle", opening);
  }, [hue]);

  const choose = (at: Oklch, live: boolean) => {
    // What the address can hold is what is chosen.
    const next = oklchToHex(at);
    setState({ hex: next, at });
    setTyped(undefined);
    setWrong(false);
    onChange(hexToOklch(next), live);
  };

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const across = clamp((event.clientX - box.left) / box.width, 0, 1);
    const down = clamp((event.clientY - box.top) / box.height, 0, 1);
    choose([LIGHT - down * (LIGHT - DARK), across * STRONG, hue], true);
  };

  const key = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = { ArrowUp: [0.02, 0], ArrowDown: [-0.02, 0], ArrowRight: [0, 0.01], ArrowLeft: [0, -0.01] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    choose([clamp(lightness + move[0] * step, DARK, LIGHT), clamp(strength + move[1] * step, 0, STRONG), hue], false);
  };

  const commit = () => {
    if (typed === undefined) return;
    const colour = fromHex(typed.trim().replace(/^#/, ""));
    if (!colour) return setWrong(true);
    choose(colour, false);
  };

  return (
    <div className="own">
      <div
        className="own-field"
        role="slider"
        tabIndex={0}
        aria-label="Lightness and strength"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(lightness * 100)}
        aria-valuetext={`lightness ${Math.round(lightness * 100)}%, strength ${Math.round((strength / STRONG) * 100)}%`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && point(event)}
        onKeyDown={key}
      >
        <canvas ref={canvas} width={48} height={30} aria-hidden="true" />
        <span className="own-thumb" style={{ left: `${(clamp(strength, 0, STRONG) / STRONG) * 100}%`, top: `${((LIGHT - clamp(lightness, DARK, LIGHT)) / (LIGHT - DARK)) * 100}%`, background: hex }} />
      </div>
      <input className="own-hue" type="range" min={0} max={359} step={1} value={Math.round(hue)} aria-label="Hue" onChange={(event) => choose([lightness, strength, Number(event.target.value)], true)} />
      <label className="own-hex">
        <span>Hex</span>
        <input
          type="text"
          value={typed ?? hex}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          maxLength={7}
          aria-invalid={wrong}
          aria-describedby={wrong ? "own-hex-wrong" : undefined}
          onChange={(event) => {
            setTyped(event.target.value);
            setWrong(false);
          }}
          onBlur={commit}
          onKeyDown={(event) => event.key === "Enter" && commit()}
        />
      </label>
      {wrong && (
        <p id="own-hex-wrong" className="own-wrong">
          Six hex digits, as #3a7bd5.
        </p>
      )}
    </div>
  );
}
