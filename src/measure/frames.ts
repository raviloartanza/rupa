// What a run of the gallery's frames tells beyond their middle time: which came late and how
// they were spread, and the way a gliding row takes the room. No page, no clock.
import type { Place } from "../canvas/types";
import { spread } from "./figures";

export type Late = {
  /** Gaps of two screen frames or more, and the screen frames that went by without one of ours. */
  late: number;
  missed: number;
  longest: number;
  /** Frames from one late one to the next: the middle, the least, the most. */
  apart?: { median: number; min: number; max: number };
  /** Late ones with another within three frames of them. */
  bunched: number;
  /** Late ones that followed a frame with a new video picture, and the share of all frames that had one. */
  marked: number;
  share: number;
};

/** @param marked for each gap, whether the frame it followed had a new video picture. */
export function lateness(gaps: number[], interval: number, marked: boolean[]): Late {
  const late = gaps.flatMap((gap, i) => (gap > interval * 1.5 ? [i] : []));
  const apart = late.slice(1).map((at, i) => at - late[i]);
  return {
    late: late.length,
    missed: late.reduce((sum, i) => sum + Math.round(gaps[i] / interval) - 1, 0),
    longest: Math.max(0, ...gaps),
    apart: apart.length ? { median: spread(apart)!.median, min: Math.min(...apart), max: Math.max(...apart) } : undefined,
    bunched: late.filter((at, i) => at - late[i - 1] <= 3 || late[i + 1] - at <= 3).length,
    marked: late.filter((i) => marked[i]).length,
    share: gaps.length ? marked.filter(Boolean).length / gaps.length : 0,
  };
}

/** A panel across and half a row down, out and back once every `period`: the pace of a finger. */
export function glideAt({ column, row }: Place, seconds: number, period: number): Place {
  const out = (1 - Math.cos((2 * Math.PI * seconds) / period)) / 2;
  return { column: column + out, row: row + out / 2 };
}
