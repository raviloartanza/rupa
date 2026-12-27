"use client";

import { useRef } from "react";
import { Icon } from "./icon";
import { MODES } from "./mode";
import { useMark } from "./use-mark";
import { setMode, useMode } from "./use-mode";

const LOOKS = { light: ["Light", "sun"], dark: ["Dark", "moon"], system: ["System", "screen"] } as const;

/**
 * The three modes under one another, one of them on. Radios, so that the arrow keys move
 * between them; `onChosen` is told of a choice made by anything else: a press, Space, or
 * Enter, on the one that stands already too.
 */
export function ModeSwitch({ onChosen }: { onChosen(): void }) {
  const mode = useMode();
  const group = useRef<HTMLFieldSetElement>(null);
  /** An arrow key is moving the choice, and the hand is not done. */
  const moving = useRef(false);
  useMark(group, "label:has(:checked)");
  return (
    <fieldset ref={group} className="grid gap-1">
      <legend className="sr-only">Mode</legend>
      <i className="choice-mark mode-mark" aria-hidden="true" />
      {MODES.map((value) => {
        const [name, icon] = LOOKS[value];
        return (
          <label
            key={value}
            className="relative flex h-11 cursor-pointer items-center gap-3 rounded-panel border-[1.5px] border-transparent px-3 text-[0.9375rem] font-medium text-ink-soft transition-colors duration-press hover:bg-ink/8 active:bg-ink/16 has-checked:border-ink has-checked:bg-ink/12 has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name="mode"
              value={value}
              checked={mode === value}
              // The light is aimed from the radio while it is in sight, then the menu goes.
              onChange={(event) => {
                setMode(value, event.target);
                if (!moving.current) onChosen();
              }}
              onClick={() => mode === value && !moving.current && onChosen()}
              onKeyDown={(event) => (moving.current = event.key.startsWith("Arrow"))}
              onKeyUp={(event) => {
                moving.current = false;
                if (event.key === "Enter") onChosen();
              }}
              className="absolute inset-0 cursor-pointer appearance-none rounded-panel"
            />
            <Icon name={icon} />
            <span>{name}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
