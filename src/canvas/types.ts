// What the canvas is given and what it offers. It knows names, pictures, videos and
// colours, and nothing of themes, of the shell, or of the page around it.

export type Preview = {
  /** A looping video with no sound track, of the same origin. */
  video: string;
  /** Its first frame, shown until the video plays. */
  still: string;
  width: number;
  height: number;
};

export type CanvasPanel = {
  slug: string;
  name: string;
  /** What it suits, as written under the panel. */
  kinds: readonly string[];
  /** Any CSS colour: the tint of mist and floor while this panel is in front. */
  accent: string;
  /** A short word beside the name, such as "Yours". */
  mark?: string;
  desktop: Preview;
  mobile: Preview;
};

/** A box of the window, in CSS pixels of the container, where a theme's panel is to stand flat,
    with the video that plays in it, if one does. */
export type Box = { slug: string; left: number; top: number; width: number; height: number; video?: HTMLVideoElement };

export type Mode = "light" | "dark";
export type Direction = "left" | "right" | "up" | "down";

/** Where the canvas is, counted in places of its lattice, so that it survives a resize. */
export type Place = { column: number; row: number };

/** The one thing the gallery's measuring page changes about the shipped canvas (src/measure/). */
export type Trial = {
  /** The slow drift on, as after a long rest, or held. */
  drift: boolean;
  /** Where a hand holds the room in this frame. */
  hand?(): Place;
  videos?: false;
  ratio?: number;
  mirror?: false;
  /** The previews' colours are not read anew and the light field is not drawn again. */
  light?: false;
  mist?: false;
  /** Drawings a frame. */
  draws?: number;
};

/** The measuring page's hold on the canvas, on a staging address that asks for it. */
export type Bench = {
  canvas: CanvasHandle;
  /** The clock the canvas draws by: handed over, as a second import of it would change how
      the gallery's own scripts are split. */
  ticker: { add(listener: () => void, once?: boolean, first?: boolean): unknown; remove(listener: () => void): void };
  /** While a trial is set the judges of the frame rate rest; unset, all is as shipped. */
  set(trial?: Trial): void;
};

export type CanvasEvents = {
  /** The room is drawn for the first time, with a picture on the panel in front. */
  onReady?(): void;
  /** Another panel is in front; null where none matches. */
  onFront?(slug: string | null): void;
  /** A panel was pressed. Nothing moves until the owner says so, with `enter`. */
  onPress?(slug: string): void;
  /** The visitor moved the canvas for the first time: the opening is over. */
  onMove?(): void;
  /** A hand has taken the room: a drag or a turn of the wheel began. */
  onDrag?(): void;
  /**
   * The panel now covers the window exactly, playing. A page can stand under it with the
   * same preview and call `reveal`, or take the video element over.
   */
  onEntered?(slug: string, video: HTMLVideoElement | null): void;
  /** The flight back has landed. */
  onLeft?(): void;
  /** The browser refused to play: the canvas is paused, and a press of "play" starts it. */
  onPlayRefused?(): void;
  /** The quality step changed; 0 is the highest. */
  onQuality?(step: number): void;
  /** Even the lowest step does not hold 45 frames a second: the grid should take over. */
  onTooSlow?(): void;
  /** WebGL was lost. */
  onLost?(): void;
};

export type CanvasOptions = CanvasEvents & {
  panels: readonly CanvasPanel[];
  mode: Mode;
  paused?: boolean;
  /** The visitor asks for less motion: no inertia, drift or tilt, and flights are fades. */
  reducedMotion?: boolean;
  /** Where to open; the first panel otherwise. */
  place?: Place | null;
  /** The panels that match a search, gathered from the start. */
  matches?: readonly string[] | null;
  /** Start inside this panel, so that `back` flies out of it. */
  entered?: string | null;
  /**
   * Turn the lights on as on a first visit. With a function, the panels behind the box it
   * gives (of a sentence, say) stay dim until the first movement or `release`.
   */
  opening?: boolean | (() => DOMRect | null);
  /** Step quality down on a slow device. On unless said otherwise. */
  governor?: boolean;
};

export type SlabReport = {
  slug: string;
  /** The front face on screen, in CSS pixels of the container: four corners, clockwise. */
  quad: { x: number; y: number }[];
  /** Receded into the mist because it does not match. */
  ghost: boolean;
  /** 1 in full light, 0 gone into the ground. */
  light: number;
  /** How much of it is drawn over what is behind it: 0 while the grid has no place for it. */
  opacity: number;
};

export type CanvasReport = {
  front: string | null;
  place: Place;
  matches: readonly string[] | null;
  paused: boolean;
  asleep: boolean;
  /** 0 on the canvas, 1 inside a panel, between them in flight. */
  inside: number;
  /** Under a hand or on its way somewhere. */
  moving: boolean;
  /** Left alone, on its slow way. */
  drifting: boolean;
  quality: number;
  playing: string[];
  /** What is held of the previews: video elements, and textures of stills and videos. */
  held: { videos: number; textures: number };
  slabs: SlabReport[];
  draws: number;
  triangles: number;
  frames: number;
  uploads: number;
  /** Bytes of textures and render targets on the graphics card. */
  bytes: number;
  /** The mean and the longest script time of a drawn frame, in ms, since the last report. */
  script: { mean: number; max: number };
};

export type CanvasHandle = {
  /** Moves the room by so many pixels, as a hand would. */
  glide(dx: number, dy: number): void;
  /** One panel on. */
  step(direction: Direction): void;
  /** Flies until a panel of this theme is in front. Resolves false if interrupted. */
  flyTo(slug: string): Promise<boolean>;
  /** Flies to one of the matching panels at random; resolves with it, or null. */
  pick(): Promise<string | null>;
  /** Flies into a panel until it covers the window. Resolves false if it was turned back. */
  enter(slug?: string): Promise<boolean>;
  /** Flies out again, to the place that was left. */
  back(): Promise<boolean>;
  /** Fades the canvas out over the page under it, then sleeps. */
  reveal(): Promise<void>;
  /** Wakes and fades the canvas back over the page, as it was left: at once where nothing
      is over it to fade in against. */
  resurface(atOnce?: boolean): Promise<void>;
  /** The room flattens and its panels slide into these boxes. Resolves false if turned back. */
  lineUp(boxes: readonly Box[]): Promise<boolean>;
  /** Out of these boxes and back into the round, from a canvas that was away or lined up.
      The panels fly once `drawn` has been called: they stand in the boxes, whole. */
  spread(boxes: readonly Box[], drawn?: () => void): Promise<boolean>;
  /** Gives up the element a theme's preview plays in, for the grid to play on, if it plays
      this video. */
  handOver(slug: string, video: string): HTMLVideoElement | null;
  /** Gathers these panels; null brings the endless canvas back where it was left. */
  setMatches(slugs: readonly string[] | null): void;
  setPaused(paused: boolean): void;
  /** `atOnce` where the change is shown from outside, as the page's own is. */
  setMode(mode: Mode, atOnce?: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setPlace(place: Place): void;
  getPlace(): Place;
  /** The panels that carry this word beside their names, such as "Yours". */
  setMarks(slugs: readonly string[], word: string): void;
  /** A ring around the panel in front, for a keyboard's focus that is on the owner's list. */
  setRing(shown: boolean): void;
  front(): string | null;
  /** Ends the opening as a movement would. */
  release(): void;
  sleep(): void;
  wake(): void;
  inspect(): CanvasReport;
  dispose(): void;
};
