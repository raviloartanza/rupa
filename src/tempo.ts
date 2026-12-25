// Temporary, for the owner to compare tempos, on a staging address only: `?tempo=1.25` or
// `?tempo=1.5` in an address makes every movement of Rupa take that many times as long, for as
// long as the tab is open, and `?tempo=1` puts it back. It is not part of any look: no prompt
// and no download carries it. To take it out once a tempo is chosen: this file, and every use
// of what it exports.
import { onStaging } from "./meter";

const TEMPOS = ["1", "1.25", "1.5"];
const KEY = "rupa.tempo";

/** What the address asks for, else what this tab was asked for before. The frames of a tab
    share its storage, so a theme has the tempo of the page around it. */
function asked(): number {
  if (typeof window === "undefined" || !onStaging(window.location.hostname)) return 1;
  try {
    const now = new URLSearchParams(window.location.search).get("tempo");
    if (now && TEMPOS.includes(now)) window.sessionStorage.setItem(KEY, now);
    const kept = window.sessionStorage.getItem(KEY);
    return kept && TEMPOS.includes(kept) ? Number(kept) : 1;
  } catch {
    return 1; // storage refused: the tempo is as shipped
  }
}

/** How many times as long every movement takes: 1 for every visitor. */
export const TEMPO = asked();

/** These times, at the tempo. */
export const tempoed = <Times extends Record<string, number>>(times: Times): Times =>
  Object.fromEntries(Object.entries(times).map(([name, time]) => [name, time * TEMPO])) as Times;

/** A theme's tokens with its durations at the tempo, as numbers its motion can read. */
export function atTempo(tokens: Record<string, string>): Record<string, string> {
  if (TEMPO === 1) return tokens;
  const timed = Object.entries(tokens).map(([name, value]) => [name, name.startsWith("duration-") ? value.replace(/[\d.]+/, (time) => String(Math.round(Number(time) * TEMPO * 1000) / 1000)) : value]);
  return { ...Object.fromEntries(timed), tempo: String(TEMPO) };
}
