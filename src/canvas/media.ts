// The pictures on the slabs: one still and one video for each preview, and one texture of
// each, whichever slabs show it (docs/ARCHITECTURE.md, The canvas).

import { LinearFilter, Texture, Vector4, VideoTexture } from "three";
import type { Preview } from "./types";

type Events = {
  /** There is a new picture to draw. */
  changed(): void;
  /** The browser refused to play without a press. */
  refused(): void;
};

export type Media = ReturnType<typeof createMedia>;

/** The part of a picture a slab of this aspect shows, as `object-fit: cover` would. */
function cropOf(preview: Preview, aspect: number) {
  const own = preview.width / preview.height;
  const x = Math.min(1, aspect / own);
  const y = Math.min(1, own / aspect);
  return new Vector4(x, y, (1 - x) / 2, (1 - y) / 2);
}

export function createMedia(preview: Preview, row: number, aspect: number, holder: HTMLElement, events: Events) {
  let video: HTMLVideoElement | null = null;
  let still: Texture | null = null;
  let moving: VideoTexture | null = null;
  let asked = false;
  /** Its still did not arrive: there is nothing to wait for. */
  let failed = false;
  /** Counted up when the still is given up: one asked for before then is not held. */
  let wave = 0;
  let live = false;
  let wanted = false;
  let callback = 0;
  let gone = false;
  /** The decoder's counts as they stood when last asked. */
  let counted = { frames: 0, dropped: 0 };

  /** A page has taken the element over (docs/ARCHITECTURE.md, Flight): until it lets go, it is the page's. */
  const taken = () => !!video && video.isConnected && video.parentElement !== holder;

  const media = {
    row,
    crop: cropOf(preview, aspect),
    /** Counted up with every new picture, so that its colours can be read again. */
    version: 0,
    /** Video pictures that have arrived, each of them a texture upload. */
    uploads: 0,
    get playing() {
      return !!video && wanted && !video.paused;
    },
    get video() {
      return video;
    },
    /** It has all the picture it is going to have for now. */
    get settled() {
      return !!(live ? moving : still) || failed;
    },
    /** How many textures it holds: its still's, its video's, or none. */
    get textures() {
      return Number(!!still) + Number(live);
    },
    texture(): Texture | null {
      return live ? moving : still;
    },
    bytes() {
      const pixels = preview.width * preview.height * 4;
      return (still ? pixels : 0) + (live ? pixels : 0);
    },
    /** Fetches the still, once. */
    load() {
      if (asked || gone) return;
      asked = true;
      const mine = wave;
      const image = new Image();
      image.decoding = "async";
      image.src = preview.still;
      image.decode().then(
        () => {
          if (gone || live || mine !== wave) return;
          still = new Texture(image);
          still.generateMipmaps = false;
          still.minFilter = LinearFilter;
          still.needsUpdate = true;
          media.version++;
          events.changed();
        },
        // A still that does not arrive leaves the slab loading; its video may still play.
        () => {
          failed = true;
          events.changed();
        },
      );
    },
    /** Gives up the still's texture, until it is loaded again. */
    unload() {
      wave++;
      asked = false;
      still?.dispose();
      still = null;
    },
    /** Gives up the video, its decoder and its texture, so that the still stands again once
        it is loaded. A page that holds the element keeps it. */
    letGo() {
      if (!video || taken()) return;
      stop();
      // The still was given up when the video's picture came.
      if (!still) asked = false;
      media.version++;
    },
    /**
     * Takes the element the grid plays this preview in, so that the slab shows the moment the
     * grid showed. It keeps playing as it moves.
     */
    adopt(element: HTMLVideoElement) {
      if (gone || element === video || element.getAttribute("src") !== preview.video) return;
      if (video && !taken()) stop();
      follow(element);
      // What it shows now, before its next picture arrives.
      if (element.readyState >= element.HAVE_CURRENT_DATA) {
        moving!.needsUpdate = true;
        arrived();
      }
    },
    /** Gives the element with its moment to the grid, which plays it on; the still is loaded
        again when it is next asked for. */
    hand(source: string): HTMLVideoElement | null {
      if (!video || !live || taken() || preview.video !== source) return null;
      const element = video;
      element.cancelVideoFrameCallback?.(callback);
      video = null;
      moving?.dispose();
      moving = null;
      live = false;
      asked = false;
      counted = { frames: 0, dropped: 0 };
      media.version++;
      return element;
    },
    play(on: boolean) {
      wanted = on;
      if (taken()) return;
      if (!on) {
        video?.pause();
        return;
      }
      if (gone) return;
      if (!video) start();
      const element = video!;
      // A page that took the element over gives it back by its removal.
      if (!element.isConnected) holder.append(element);
      if (!element.paused) return;
      element.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError" && wanted) {
          wanted = false;
          events.refused();
        }
      });
    },
    /** The frames decoded and dropped since it was last asked; none while it does not play. */
    tally() {
      if (!media.playing) return null;
      const quality = video!.getVideoPlaybackQuality?.();
      if (!quality) return null;
      const since = { frames: quality.totalVideoFrames - counted.frames, dropped: quality.droppedVideoFrames - counted.dropped };
      counted = { frames: quality.totalVideoFrames, dropped: quality.droppedVideoFrames };
      return since;
    },
    dispose() {
      gone = true;
      if (video && !taken()) stop();
      moving?.dispose();
      still?.dispose();
    },
  };

  /** Stops the element for good and drops it with its texture. */
  function stop() {
    const element = video!;
    element.pause();
    element.cancelVideoFrameCallback?.(callback);
    element.removeAttribute("src");
    element.load();
    element.remove();
    video = null;
    moving?.dispose();
    moving = null;
    live = false;
    counted = { frames: 0, dropped: 0 };
  }

  function frame() {
    if (!video) return;
    callback = video.requestVideoFrameCallback(frame);
    arrived();
  }

  /** The video has a picture: it is what the slab shows from now on. */
  function arrived() {
    live = true;
    media.version++;
    media.uploads++;
    // The video's picture is on the graphics card: its still is not needed there again.
    if (still) {
      still.dispose();
      still = null;
    }
    events.changed();
  }

  function start() {
    video = document.createElement("video");
    video.muted = video.defaultMuted = video.loop = video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.preload = "auto";
    video.src = preview.video;
    follow(video);
  }

  /** Holds an element and draws from it. */
  function follow(element: HTMLVideoElement) {
    video = element;
    holder.append(video);
    moving = new VideoTexture(video);
    if ("requestVideoFrameCallback" in video) callback = video.requestVideoFrameCallback(frame);
    else {
      (video as HTMLVideoElement).addEventListener("timeupdate", () => {
        live = true;
        media.version++;
        events.changed();
      });
    }
  }

  return media;
}
