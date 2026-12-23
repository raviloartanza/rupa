import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMedia } from "./media";

type Fake = ReturnType<typeof fakeVideo>;
let made: Fake[] = [];

function fakeVideo() {
  const video = {
    isConnected: false,
    parentElement: null as unknown,
    paused: true,
    src: "",
    muted: false,
    defaultMuted: false,
    loop: false,
    playsInline: false,
    preload: "",
    setAttribute: () => {},
    removeAttribute: () => {},
    addEventListener: () => {},
    load: () => {},
    remove: vi.fn(),
    play: vi.fn(async () => {
      video.paused = false;
    }),
    pause: vi.fn(() => {
      video.paused = true;
    }),
  };
  return video;
}

/** Puts an element into a parent, as `append` does. */
const holds = (parent: unknown, video: Fake) => {
  video.isConnected = parent !== null;
  video.parentElement = parent;
};

beforeEach(() => {
  made = [];
  vi.stubGlobal("document", {
    createElement: () => {
      made.push(fakeVideo());
      return made[made.length - 1];
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

const events = { changed: () => {}, refused: () => {} };
const preview = { video: "a.mp4", still: "a.avif", width: 1280, height: 800 };

describe("a preview's video", () => {
  const holder = { append: (video: Fake) => holds(holder, video) };
  const play = () => {
    const media = createMedia(preview, 0, 1.6, holder as unknown as HTMLElement, events);
    media.play(true);
    return media;
  };

  it("stands in the canvas while it plays, and rests when it is not wanted", () => {
    const media = play();
    expect(made[0].parentElement).toBe(holder);
    expect(made[0].play).toHaveBeenCalled();
    media.play(false);
    expect(made[0].paused).toBe(true);
  });

  // The theme's page takes the element over and plays it on (docs/ARCHITECTURE.md, Flight).
  it("is left alone while a page holds it, and taken back once it is free", () => {
    const media = play();
    holds({}, made[0]);
    media.play(false);
    expect(made[0].pause).not.toHaveBeenCalled();
    made[0].paused = true;
    made[0].play.mockClear();
    media.play(true);
    expect(made[0].play).not.toHaveBeenCalled();
    expect(made[0].parentElement).not.toBe(holder);

    holds(null, made[0]);
    media.play(true);
    expect(made[0].parentElement).toBe(holder);
    expect(made[0].play).toHaveBeenCalled();
  });

  it("is not torn down under the page that holds it", () => {
    const media = play();
    holds({}, made[0]);
    media.dispose();
    expect(made[0].pause).not.toHaveBeenCalled();
    expect(made[0].remove).not.toHaveBeenCalled();
  });

  it("tells what its decoder counted since it was last asked, and nothing at rest", () => {
    const media = play();
    let counted = { totalVideoFrames: 120, droppedVideoFrames: 3 };
    Object.assign(made[0], { getVideoPlaybackQuality: () => counted });
    expect(media.tally()).toEqual({ frames: 120, dropped: 3 });
    counted = { totalVideoFrames: 180, droppedVideoFrames: 15 };
    expect(media.tally()).toEqual({ frames: 60, dropped: 12 });
    media.play(false);
    expect(media.tally()).toBeNull();
  });
});
