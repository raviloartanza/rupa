// The rows of the gallery's run. Each changes one thing about the shipped canvas, at rest on
// its slow drift or gliding under a hand, and the shipped state is measured again at the end.
// No page.
import type { Trial } from "../canvas/types";

export type GalleryRow = {
  id: string;
  name: string;
  glide?: boolean;
  trial: Trial;
  /** The canvas stops altogether. */
  asleep?: boolean;
  /** Pictures of videos that have sent one already stay off the graphics card. */
  noUpload?: boolean;
  /** The navbar is drawn without the shadow it casts over the canvas. */
  noShadow?: boolean;
  /** Tells nothing where no video plays. */
  needsVideo?: boolean;
  /** What the figure is not. */
  note?: string;
};

const HELD_BACK = "the videos decode and the canvas redraws at their pace, but their pictures stay off the card: each slab keeps the last one, and the browser may count a picture nobody takes as dropped";
const STOPPED = "the videos are stopped; the drift is kept on, so that the canvas still draws every frame";
const NO_LIGHT = "the videos' colours are not read anew and the light field is not drawn again: the last ones are still read, at the same cost";

/** @param ratio the pixel ratio the canvas draws at, as shipped. */
export function galleryPlan({ ratio }: { ratio: number }): GalleryRow[] {
  const rest = (id: string, name: string, trial: Partial<Trial> = {}, more: Partial<GalleryRow> = {}): GalleryRow => ({ id, name, trial: { drift: true, ...trial }, ...more });
  const glide = (id: string, name: string, trial: Partial<Trial> = {}, more: Partial<GalleryRow> = {}) => rest(id, name, { ...trial, drift: false }, { glide: true, ...more });
  const coarser = [1.5, 1].filter((other) => other < ratio - 0.01);
  return [
    rest("shipped", "At rest, as shipped (drifting)"),
    rest("held", "At rest, drift held", { drift: false }),
    rest("no-videos", "Videos stopped", { videos: false }, { needsVideo: true, note: STOPPED }),
    rest("no-upload", "Videos play, pictures not uploaded", {}, { noUpload: true, needsVideo: true, note: HELD_BACK }),
    rest("no-mirror", "Without the floor's mirror", { mirror: false }),
    rest("no-light", "Without the light targets", { light: false }, { note: NO_LIGHT }),
    rest("no-mist", "Without the mist", { mist: false }, { note: "the plain ground shows where the mist was" }),
    rest("no-shadow", "Without the navbar's shadow", {}, { noShadow: true }),
    ...coarser.map((other) => rest(`ratio-${other}`, `Pixel ratio ${other}`, { ratio: other })),
    rest("asleep", "Canvas draws nothing", {}, { asleep: true, note: "no frame of the canvas and no video: the page, the names, and the last picture stand as they are" }),
    ...[2, 4].map((draws) => rest(`draws-${draws}`, `Drawn ${draws} times a frame`, { draws })),
    glide("glide", "Gliding, as shipped"),
    glide("glide-no-videos", "Gliding, videos stopped", { videos: false }, { needsVideo: true }),
    glide("glide-no-upload", "Gliding, pictures not uploaded", {}, { noUpload: true, needsVideo: true, note: "a video that starts on the way still sends its first picture" }),
    ...(coarser.includes(1) ? [glide("glide-ratio-1", "Gliding, pixel ratio 1", { ratio: 1 })] : []),
    rest("again", "At rest, as shipped, again"),
    glide("glide-again", "Gliding, as shipped, again"),
  ];
}
