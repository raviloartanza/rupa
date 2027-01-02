// The signs in which one icon takes another's place (DESIGN.md, Icons). Every icon of Rupa's
// own interface is Lucide's, as drawn: its size and stroke are given once, in the shell's
// layout, and it moves only as a whole (shell.css).
import { Check, Copy, Monitor, Moon, Pause, Play, Sun, type LucideIcon } from "lucide-react";
import type { Mode } from "./mode";

/** All stand in one place and the one in force is seen: on a change, one melts into the other. */
const Melt = ({ signs, now }: { signs: Record<string, LucideIcon>; now: string }) => (
  <span className="melt">
    {Object.entries(signs).map(([name, Sign]) => (
      <Sign key={name} data-now={name === now || undefined} />
    ))}
  </span>
);

/** What a press would do. */
export const PlayPause = ({ paused }: { paused: boolean }) => <Melt signs={{ pause: Pause, play: Play }} now={paused ? "play" : "pause"} />;

export const CopySign = ({ copied }: { copied: boolean }) => <Melt signs={{ ready: Copy, copied: Check }} now={copied ? "copied" : "ready"} />;

export const MODE_SIGNS: Record<Mode, LucideIcon> = { light: Sun, dark: Moon, system: Monitor };

/** The mode in force. */
export const ModeSign = ({ mode }: { mode: Mode }) => <Melt signs={MODE_SIGNS} now={mode} />;
