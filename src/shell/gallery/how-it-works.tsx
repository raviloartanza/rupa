"use client";

// "How it works" (PRD, FR-27): three steps in a menu out of its button, each with a small
// drawing that moves while the menu is open (how-drawings.tsx).
import { useRef } from "react";
import { playDrawings } from "../../motion/how";
import { DURATION } from "../../motion/names";
import { Popover } from "../popover";
import { Explore, HandIt, MakeItYours, MOVES } from "./how-drawings";

const STEPS = [
  ["Explore", "Drag, search, or filter until a look fits.", Explore],
  ["Make it yours", "Pick its colours and type. Every theme has a guide to its components.", MakeItYours],
  ["Hand it to your agent", "Copy the prompt into your coding agent. It designs your screens in that look.", HandIt],
] as const;

export function HowItWorks({ onToggle }: { onToggle(open: boolean): void }) {
  const list = useRef<HTMLOListElement>(null);
  const playing = useRef<Animation[]>([]);
  const gone = useRef(0);
  return (
    <Popover
      id="how-menu"
      label="How it works"
      width={340}
      className="nav-menu how"
      below
      onToggle={(open) => {
        const cancel = () => playing.current.forEach((one) => one.cancel());
        window.clearTimeout(gone.current);
        if (open) {
          cancel();
          playing.current = playDrawings(list.current!, MOVES);
        } else {
          // Closing, they stop where they are, so that nothing jumps while the menu goes, and
          // once it is gone nothing of them is left.
          playing.current.forEach((one) => one.pause());
          gone.current = window.setTimeout(cancel, DURATION.small * 1000);
        }
        onToggle(open);
      }}
    >
      <h2>How it works</h2>
      <ol ref={list}>
        {STEPS.map(([title, text, Drawing]) => (
          <li key={title}>
            <Drawing />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </Popover>
  );
}
