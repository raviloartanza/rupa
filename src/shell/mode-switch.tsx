"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useRef } from "react";
import { MODES } from "./mode";
import { useMark } from "./use-mark";
import { setMode, useMode } from "./use-mode";

const LOOKS = { light: ["Light", Sun], dark: ["Dark", Moon], system: ["System", Monitor] } as const;

/** The three modes, one of them on. Radios, so that the arrow keys move between them. With
    `named`, each stands with its name beside its icon, as in the navbar's sheet. */
export function ModeSwitch({ named }: { named?: boolean }) {
  const mode = useMode();
  const group = useRef<HTMLFieldSetElement>(null);
  useMark(group, "label:has(:checked)");
  return (
    <fieldset ref={group} className="inline-flex rounded-full border border-line bg-raised p-0.5">
      <legend className="sr-only">Mode</legend>
      <i className="choice-mark mode-mark" aria-hidden="true" />
      {MODES.map((value) => {
        const [name, Icon] = LOOKS[value];
        return (
          <label
            key={value}
            title={name}
            className={`relative flex h-11 ${named ? "gap-1.5 px-3 text-sm" : "w-11"} cursor-pointer items-center justify-center rounded-full border-[1.5px] border-transparent text-ink-soft transition-colors duration-press hover:bg-ink/8 has-checked:border-ink has-checked:bg-ink/12 has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-ink`}
          >
            <input type="radio" name="mode" value={value} checked={mode === value} onChange={(event) => setMode(value, event.target)} className="absolute inset-0 cursor-pointer appearance-none rounded-full" />
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
            <span className={named ? undefined : "sr-only"}>{name}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
