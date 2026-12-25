// What a run is told as: the rows of the table and the text that is copied, from one source.
import { longest, type Frame, type Spread } from "./figures";

export type Row = {
  name: string;
  /** The canvas in device pixels. */
  canvas: string;
  rate?: number;
  frame?: Spread;
  gpu?: Spread;
  /** The time of one drawing from several a frame, where the graphics card cannot be timed. */
  drawing?: { ms: number; under: boolean };
  /** Draw calls of one drawing, which show that a switch took effect. */
  calls?: number;
  standIn?: boolean;
  note?: string;
  failed?: string;
};

export type Visit =
  | { none: string }
  | {
      /** Milliseconds to the first frame from the opening of the page, which counts the time a
          password takes to type, and from the moment its document began to arrive; and of
          them the building. */
      first: number;
      arrived: number;
      built: number;
      /** When the scene was asked for, from the moment the document began to arrive; and what
          the scene says each stage of its start took, where it says. */
      asked?: number;
      stages?: [name: string, ms: number][];
      /** Each step the judge took or gave back: when after the first frame, and the rate that made it. */
      steps: { step: number; at: number; rate: number; back?: boolean }[];
      rates: { rate: number; step: number }[];
      frames: Frame[];
      watched: number;
      /** Long blocks of the main thread since the page opened, where the browser tells. */
      blocks?: Frame[];
    };

/** `unmeasured` says why there are no rows, where there are none. */
export type Report = { title: string; device: [string, string][]; visit: string[]; rows: Row[]; journey?: string[]; /** How the page stood where the run put it. */ scroll?: string; unmeasured?: string; notes: string[] };

/** A frame of the slow scroll: how long it took, and where in the story what it drew stood. */
export type Step = { ms: number; station: number; back: boolean };

/** What one slow scroll through the story tells, `interval` being the screen's own time a frame. */
export function journeyLines(steps: Step[], interval: number, stations: number): string[] {
  const late = steps.filter((step) => step.ms > interval * 1.5);
  const took = steps.reduce((sum, step) => sum + step.ms, 0);
  const between = Array.from({ length: stations - 1 }, (_, from) => `${from} to ${from + 1}: ${late.filter((step) => Math.min(stations - 2, Math.floor(step.station)) === from).length}`);
  const worst = [...late].sort((a, b) => b.ms - a.ms).slice(0, 8);
  return [
    `From the hero to the end of the story and back, ${Math.round(took / 1000)} s: ${late.length} of ${steps.length} frames came late, the longest ${Math.round(Math.max(0, ...steps.map((step) => step.ms)))} ms`,
    `Late frames between the stations, both ways: ${between.join(", ")}`,
    `The latest of them: ${worst.map((step) => `${Math.round(step.ms)} ms at station ${step.station.toFixed(1)} ${step.back ? "on the way back" : "on the way out"}`).join(", ") || "none"}`,
  ];
}

const seconds = (ms: number) => (ms / 1000).toFixed(1);
const figures = (spread: Spread | undefined) => (spread ? `${spread.median.toFixed(1)} / ${spread.worst.toFixed(1)}` : "-");
const times = (frames: Frame[]) => frames.map(({ at, ms }) => `${Math.round(ms)} ms at ${seconds(at)} s`).join(", ");

export function cells(row: Row) {
  const drawn = row.drawing && `${row.drawing.under ? "under " : ""}${row.drawing.ms.toFixed(1)} by 4 drawings`;
  return { rate: row.rate === undefined ? "-" : String(Math.round(row.rate)), frame: figures(row.frame), gpu: row.gpu ? figures(row.gpu) : (drawn ?? "-") };
}

export function visitLines(visit: Visit): string[] {
  if ("none" in visit) return [visit.none];
  const slow = visit.frames.filter((frame) => frame.ms > 50).length;
  return [
    `First frame: ${seconds(visit.first)} s after opening the page, ${seconds(visit.arrived)} s after the page began to arrive (the scene took ${seconds(visit.built)} s to build)`,
    ...(visit.stages?.length
      ? [
          `The scene was asked for ${seconds(visit.asked ?? 0)} s after the page began to arrive`,
          `Its start: ${visit.stages.map(([name, ms]) => `${name} ${Math.round(ms)} ms`).join(", ")}`,
        ]
      : []),
    ...(visit.steps.length
      ? visit.steps.map(({ step, at, rate, back }) => `Step ${step} ${back ? "given back" : "taken"} ${seconds(at)} s after the first frame, at ${Math.round(rate)} frames a second`)
      : ["No step was taken"]),
    `Frames a second, each second the judge counted: ${visit.rates.map(({ rate, step }) => `${Math.round(rate)} (step ${step})`).join(", ") || "none"}`,
    `Longest frames in the first ${Math.round(visit.watched / 1000)} s: ${times(longest(visit.frames, 5)) || "none"}`,
    `Frames over 50 ms: ${slow} of ${visit.frames.length} in ${Math.round(visit.watched / 1000)} s`,
    ...(visit.blocks ? [`Longest blocks of the main thread since the page opened: ${times(longest(visit.blocks, 3)) || "none over 50 ms"}`] : []),
  ];
}

export const HEADINGS = ["Scene at rest in the hero", "Canvas", "Frames a second", "Frame ms (middle / worst 1 in 20)", "Graphics card ms (middle / worst 1 in 20)", "Draw calls"];

export const rowName = (row: Row) => (row.standIn ? `${row.name} (stand-in)` : row.name);

function line(row: Row) {
  if (row.failed) return `${rowName(row)} | not measured: ${row.failed}`;
  const { rate, frame, gpu } = cells(row);
  return [rowName(row), row.canvas, rate, frame, gpu, row.calls ?? "-", ...(row.note ? [row.note] : [])].join(" | ");
}

export function asText({ title, device, visit, rows, journey, scroll, unmeasured, notes }: Report): string {
  return [
    `Rupa scene measure: ${title}`,
    "",
    "DEVICE",
    ...device.map(([name, value]) => `${name}: ${value}`),
    "",
    "WHAT A VISITOR GETS (started as on the real page, the judge at work)",
    ...visit,
    "",
    "WHAT COSTS WHAT",
    ...(unmeasured ? [`Not measured: ${unmeasured}`] : [HEADINGS.join(" | "), ...rows.map(line)]),
    ...(journey ? ["", "ONE SLOW SCROLL", ...journey] : []),
    ...(scroll ? ["", scroll] : []),
    "",
    "NOTES",
    ...notes,
  ].join("\n");
}
