// What the gallery's run is told as: the rows of the table and the text that is copied, from
// one source.
import type { Spread } from "./figures";
import type { Late } from "./frames";

export type Measured =
  | { name: string; failed: string }
  | {
      name: string;
      failed?: undefined;
      /** The canvas in device pixels. */
      canvas: string;
      rate: number;
      frame: Spread;
      late: Late;
      /** How long was counted. */
      seconds: number;
      /** Frames a second the canvas drew anew, and the draw calls of such a frame. */
      drawn: number;
      calls?: number;
      /** The processor's time in a drawn frame's work, uploads apart. */
      work?: Spread;
      /** Pictures sent to the card a second, and the processor's time in them in a frame that had any. */
      uploads: number;
      upload?: Spread;
      /** Frames of the videos a second. */
      video: { shown: number; dropped: number };
      /** Videos whose first data arrived while it was counted: each a new decoder at work. */
      loaded: number;
      gpu?: Spread;
      note?: string;
    };

export type GalleryReport = { title: string; once: string[]; device: [string, string][]; visit: string[]; rows: Measured[]; notes: string[] };

export const figures = (spread: Spread) => `${spread.median.toFixed(1)} / ${spread.worst.toFixed(1)}`;
const rough = (value: number) => String(Number(value.toFixed(1)));

function lateLines({ late, seconds }: Extract<Measured, { failed?: undefined }>) {
  if (!late.late) return ["none late"];
  return [
    `late ${rough(late.late / seconds)} a second (${late.missed} screen frames missed), longest ${Math.round(late.longest)} ms`,
    ...(late.apart ? [`every ${rough(late.apart.median)} frames in the middle (${late.apart.min} to ${late.apart.max}), ${late.bunched} of ${late.late} in bunches`] : []),
    ...(late.share ? [`${late.marked} of ${late.late} after a new video picture (${Math.round(late.share * 100)}% of frames had one)`] : []),
  ];
}

/** Everything of a row beyond its two figures. */
export function detail(row: Extract<Measured, { failed?: undefined }>): string[] {
  const { video } = row;
  return [
    ...lateLines(row),
    `canvas ${row.canvas}`,
    `drawn ${rough(row.drawn)}/s`,
    ...(row.calls === undefined ? [] : [`${row.calls} calls`]),
    ...(row.work ? [`processor ${figures(row.work)} ms`] : []),
    ...(row.upload ? [`uploads ${rough(row.uploads)} a second, ${figures(row.upload)} ms`] : []),
    ...(video.shown || video.dropped ? [`video ${Math.round(video.shown)} shown, ${rough(video.dropped)} dropped a second`] : []),
    ...(row.loaded ? [`videos loaded anew: ${row.loaded}`] : []),
    ...(row.gpu ? [`card ${figures(row.gpu)} ms`] : []),
    ...(row.note ? [row.note] : []),
  ];
}

const line = (row: Measured) =>
  row.failed !== undefined ? `${row.name} | not measured: ${row.failed}` : [row.name, Math.round(row.rate), figures(row.frame), ...detail(row)].join(" | ");

export function asText({ title, once, device, visit, rows, notes }: GalleryReport): string {
  return [
    `Rupa gallery measure: ${title}`,
    "",
    "ONCE",
    ...once,
    "",
    "DEVICE",
    ...device.map(([name, value]) => `${name}: ${value}`),
    "",
    "WHAT A VISITOR GETS (the gallery as it opens, both judges at work)",
    ...visit,
    "",
    "WHAT COSTS WHAT",
    "Row | Frames a second | Frame ms (middle / worst 1 in 20) | the late frames, then what was drawn and what it cost",
    ...rows.map(line),
    "",
    "NOTES",
    ...notes,
  ].join("\n");
}
