// The measuring run of the gallery's canvas (/?measure, on a staging address only). The
// gallery opens as a visitor gets it and is watched; then one row after another changes one
// thing about it, from outside or through the canvas's bench, and at the end all is as it
// was. Nothing is sent anywhere. Only that address loads this.
import { canvasRefusal, type Refusal } from "../canvas/support";
import type { Bench, Place } from "../canvas/types";
import { drawnInSoftware } from "../frame/capability.js";
import { describeDevice, savesData, sinceArrival, webglName } from "./device";
import { rateOf, spread } from "./figures";
import { glideAt, lateness } from "./frames";
import { galleryPlan, type GalleryRow } from "./gallery-plan";
import { asText, type GalleryReport, type Measured } from "./gallery-report";
import { galleryView } from "./gallery-view";
import { tapGL, type Tally } from "./gl";
import { nextFrame, sleep, unlessHalted, watchSurroundings } from "./halt";
import { createPanel } from "./panel";
import type { Pace } from "./run";

type GalleryPace = Pick<Pace, "settle" | "settleFrames" | "length" | "lengthFrames" | "watch">;
const PACE: GalleryPace = { settle: 600, settleFrames: 8, length: 2000, lengthFrames: 20, watch: 6000 };
/** A gliding row goes out and back in this long, in seconds: what is counted of one. */
const PERIOD = 2;
/** The longest the canvas is waited for. */
const ARRIVES = 60_000;

const NO_CANVAS: Record<Refusal, string> = {
  "no-webgl": "this browser has no WebGL 2",
  "saves-data": "data saver is on",
  "forced-colours": "the system forces its colours",
  software: "this browser draws WebGL in software",
};

const videos = () => [...document.querySelectorAll<HTMLVideoElement>(".room video")];
const playing = () => videos().filter((video) => !video.paused);

/** The canvas once it has drawn its first picture, or why there will be none. */
async function arrival(halt: AbortSignal) {
  const since = performance.now();
  for (;;) {
    const bench = window.__rupaBench;
    const gallery = document.querySelector<HTMLElement>(".gallery");
    const stage = document.querySelector<HTMLCanvasElement>(".room-canvas canvas");
    if (bench && stage && gallery?.hasAttribute("data-ready")) return { bench, stage, at: performance.now() };
    if (gallery?.dataset.view === "grid") {
      const refusal = canvasRefusal();
      return `The gallery shows the grid here: ${refusal ? NO_CANVAS[refusal] : "it was chosen before, reduced motion is on, or the canvas gave up. Open the gallery without ?measure, switch to the canvas, and open this address again"}.`;
    }
    if (performance.now() - since > ARRIVES) return `The canvas did not draw a picture within ${ARRIVES / 1000} seconds.`;
    await unlessHalted(nextFrame(), halt);
  }
}

/** Notes whether the browser refused to play without a press. */
function watchPlay() {
  const own = HTMLMediaElement.prototype.play;
  let refused = false;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    const started = own.call(this);
    started.catch((error: DOMException) => void (refused ||= error.name === "NotAllowedError"));
    return started;
  };
  return { refused: () => refused, restore: () => void (HTMLMediaElement.prototype.play = own) };
}

type Drawn = { at: number; work: number; tally: Tally; query?: WebGLQuery };
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

/** Records what each tick of the page's animation clock did: its first and last listeners
    stand around the canvas's own. */
function recorder(stage: HTMLCanvasElement, ticker: Bench["ticker"]) {
  const tap = tapGL(WebGL2RenderingContext.prototype, stage);
  // The context three made for this canvas.
  const gl = stage.getContext("webgl2")!;
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2") as Timer | null;
  let ticks: Drawn[] = [];
  let counting = false;
  let at = 0;
  let query: WebGLQuery | undefined;
  const before = () => {
    at = performance.now();
    query = (counting && timer && gl.createQuery()) || undefined;
    if (query) gl.beginQuery(timer!.TIME_ELAPSED_EXT, query);
  };
  const after = () => {
    const tally = tap.take();
    if (query) {
      gl.endQuery(timer!.TIME_ELAPSED_EXT);
      if (!tally.calls) gl.deleteQuery(query);
    }
    ticks.push({ at, work: performance.now() - at - tally.ms, tally, query: tally.calls ? query : undefined });
  };
  const detach = () => {
    ticker.remove(before);
    ticker.remove(after);
  };

  return {
    timed: !!timer,
    hold: tap.hold,
    /** Call after the canvas was woken, which puts its own listener last. */
    attach() {
      detach();
      ticker.add(before, false, true);
      ticker.add(after);
    },
    /** From here the ticks are kept, and the card is timed in each that draws. */
    start() {
      ticks = [];
      counting = true;
    },
    /** The ticks since `start`. Each drawn one holds a query until `card` reads it. */
    stop() {
      counting = false;
      return ticks.splice(0);
    },
    /** The card's time for each of these that drew, in milliseconds. Read back frames later. */
    async card(drawn: Drawn[], halt: AbortSignal) {
      const times: number[] = [];
      let waiting = drawn.flatMap((tick) => tick.query ?? []);
      for (let frames = 0; waiting.length && frames < 30; frames++) {
        await unlessHalted(nextFrame(), halt);
        waiting = waiting.filter((one) => {
          if (!gl.getQueryParameter(one, gl.QUERY_RESULT_AVAILABLE)) return true;
          if (!gl.getParameter(timer!.GPU_DISJOINT_EXT)) times.push(gl.getQueryParameter(one, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(one);
          return false;
        });
      }
      return times;
    },
    restore() {
      detach();
      tap.restore();
    },
  };
}

type Recorder = ReturnType<typeof recorder>;

/** The times of the frames over at least so long and so many. */
async function frames(ms: number, least: number, halt: AbortSignal, each?: () => void) {
  const stamps = [await unlessHalted(nextFrame(), halt)];
  while (stamps.length <= least || stamps.at(-1)! - stamps[0] < ms) {
    stamps.push(await unlessHalted(nextFrame(), halt));
    each?.();
  }
  return stamps;
}

/** Counts the frames of a while, with what was done in each. */
async function count(record: Recorder, ms: number, least: number, halt: AbortSignal, each: () => void) {
  const quality = () => new Map(videos().map((video) => [video, video.getVideoPlaybackQuality?.()]));
  let loaded = 0;
  // A video's first data, not a resume or a loop coming round: a new decoder at work.
  const arrived = () => void loaded++;
  document.addEventListener("loadeddata", arrived, true);
  const before = quality();
  record.start();
  const stamps = await frames(ms, least, halt, each).finally(() => document.removeEventListener("loadeddata", arrived, true));
  const ticks = record.stop();
  const after = quality();

  const video = { shown: 0, dropped: 0 };
  const seconds = (stamps.at(-1)! - stamps[0]) / 1000;
  for (const [element, now] of after) {
    if (!now) continue;
    const then = before.get(element);
    const dropped = now.droppedVideoFrames - (then?.droppedVideoFrames ?? 0);
    video.dropped += dropped / seconds;
    video.shown += (now.totalVideoFrames - (then?.totalVideoFrames ?? 0) - dropped) / seconds;
  }
  const gaps = stamps.slice(1).map((time, i) => time - stamps[i]);
  // Whether a new picture of a video came in the frame each gap followed.
  const marked = gaps.map((_, i) => ticks.some((tick) => tick.at >= stamps[i] && tick.at < stamps[i + 1] && tick.tally.videos > 0));
  // Read for every count, as that also gives the queries back.
  return { stamps, gaps, marked, ticks, seconds, video, loaded, card: await record.card(ticks, halt) };
}

/** What every row is measured with, and the place each starts from. */
type Run = { bench: Bench; stage: HTMLCanvasElement; record: Recorder; pace: GalleryPace; interval: number; start: Place; halt: AbortSignal; each(): void };

/** One row: the shipped canvas with one thing changed, settled and then counted. */
async function measureRow(row: GalleryRow, { bench, stage, record, pace, interval, start, halt, each }: Run): Promise<Measured> {
  const { canvas } = bench;
  const began = performance.now();
  bench.set({ ...row.trial, hand: row.glide ? () => glideAt(start, (performance.now() - began) / 1000, PERIOD) : undefined });
  record.hold(!!row.noUpload);
  const capsule = row.noShadow ? document.querySelector<HTMLElement>(".nav-capsule") : null;
  if (capsule) capsule.style.filter = "none";
  try {
    record.attach();
    await frames(pace.settle, pace.settleFrames, halt, each);
    if (row.asleep) {
      // Put to sleep once it has drawn, so that its last picture stands.
      canvas.sleep();
      await frames(pace.settle / 2, pace.settleFrames, halt, each);
    }
    const { gaps, marked, ticks, seconds, video, loaded, card } = await count(record, pace.length, pace.lengthFrames, halt, each);
    const drawn = ticks.filter((tick) => tick.tally.calls > 0);
    const sending = ticks.filter((tick) => tick.tally.sent > 0);
    return {
      name: row.name,
      canvas: `${stage.width}x${stage.height}`,
      rate: rateOf(gaps),
      frame: spread(gaps)!,
      late: lateness(gaps, interval, marked),
      seconds,
      drawn: drawn.length / seconds,
      calls: spread(drawn.map((tick) => tick.tally.calls))?.median,
      work: spread(drawn.map((tick) => tick.work)),
      uploads: sending.reduce((sum, tick) => sum + tick.tally.sent, 0) / seconds,
      upload: spread(sending.map((tick) => tick.tally.ms)),
      video,
      loaded,
      gpu: spread(card),
      note: row.note,
    };
  } finally {
    record.hold(false);
    capsule?.style.removeProperty("filter");
    if (row.asleep) canvas.wake();
    canvas.setPlace(start);
  }
}

/** The gallery as it opens, watched for a while with both judges at work. */
async function visitor(bench: Bench, record: Recorder, watch: number, halt: AbortSignal, each: () => void) {
  record.attach();
  const steps = [bench.canvas.inspect().quality];
  const counted = await count(record, watch, 2, halt, each);
  steps.push(bench.canvas.inspect().quality);
  const { stamps, gaps } = counted;
  // A second in which no frame began shows as none.
  const bySecond = Array.from({ length: Math.ceil(counted.seconds) }, (): number[] => []);
  gaps.forEach((gap, i) => bySecond[Math.floor((stamps[i] - stamps[0]) / 1000)].push(gap));
  return { ...counted, steps, rates: bySecond.map((second) => Math.round(rateOf(second))) };
}

const describeVideo = (video: HTMLVideoElement) =>
  `${video.videoWidth}x${video.videoHeight} ${video.paused ? "paused" : "playing"} (ready state ${video.readyState} of 4)`;

export async function measureGallery(signal: AbortSignal) {
  if (signal.aborted) return;
  const panel = createPanel("Measuring the gallery", "Keep this tab in front, leave the window as it is, and do not touch the screen: about a minute.");
  const halt = new AbortController();
  signal.addEventListener("abort", () => {
    panel.remove();
    halt.abort("The page was left.");
  });
  document.addEventListener("visibilitychange", () => void (document.hidden && halt.abort("The tab was hidden, or not in front.")), { signal: halt.signal });
  const play = watchPlay();
  const pace = { ...PACE, ...window.rupaMeasure };
  let record: Recorder | undefined;
  let lock: WakeLockSentinel | undefined;
  let held: Bench | undefined;
  try {
    panel.progress(0, "Waiting for the canvas to draw its first picture.");
    const arrived = await arrival(halt.signal);
    if (typeof arrived === "string") return panel.stopped("Nothing to measure", arrived);
    const { bench, stage, at } = arrived;
    held = bench;
    watchSurroundings(stage, halt);
    // A canvas that was lost, or gave way to the grid, takes its bench with it.
    const each = () => void (window.__rupaBench !== bench && halt.abort("The canvas stopped: it was lost, or too slow and gave way to the grid."));
    lock = await navigator.wakeLock?.request("screen").catch(() => undefined);
    record = recorder(stage, bench.ticker);

    panel.progress(0.02, `Watching the gallery for ${Math.round(pace.watch / 1000)} seconds, as a visitor gets it.`);
    const watched = await visitor(bench, record, pace.watch, halt.signal, each);
    const { canvas } = bench;
    const shipped = { ratio: stage.width / stage.clientWidth, playing: playing().length, paused: canvas.inspect().paused, videos: videos().map(describeVideo) };

    panel.progress(0.12, "Reading the screen's own frame rate, with the canvas asleep.");
    canvas.sleep();
    const idle = await frames(pace.length / 2, 2, halt.signal);
    canvas.wake();
    const interval = spread(idle.slice(1).map((time, i) => time - idle[i]))!.median;

    const plan = galleryPlan({ ratio: shipped.ratio });
    const rows: Measured[] = [];
    const stepBefore = canvas.inspect().quality;
    const run: Run = { bench, stage, record, pace, interval, start: canvas.getPlace(), halt: halt.signal, each };
    for (const [i, row] of plan.entries()) {
      panel.progress(0.15 + (0.85 * i) / plan.length, `${i + 1} of ${plan.length}: ${row.name}`);
      if (row.needsVideo && !shipped.playing) rows.push({ name: row.name, failed: "no video plays" });
      else rows.push(await measureRow(row, run));
    }
    bench.set();
    const stepAfter = canvas.inspect().quality;

    const late = lateness(watched.gaps, interval, watched.marked);
    const card = webglName();
    // The canvas's own widths for its three layouts.
    const device = stage.clientWidth < 768 ? "phone" : stage.clientWidth < 1024 ? "tablet" : "laptop";
    const report: GalleryReport = {
      title: `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      once: [
        `Canvas: ${stage.width}x${stage.height} device pixels at pixel ratio ${Math.round(shipped.ratio * 100) / 100}, laid out for a ${device}`,
        `Videos: ${shipped.playing} play of ${shipped.videos.length} held${shipped.videos.length ? `: ${shipped.videos.join(", ")}` : ""}`,
        ...(shipped.playing
          ? []
          : [
              play.refused()
                ? "The browser refused to play the videos without a press (on an iPhone, Low Power Mode does this): rows that need them are not measured."
                : `No video plays${shipped.paused ? ", as the previews are paused (a browser that refuses to play without a press pauses them too)" : savesData() ? ", as data saver is on" : ""}: rows that need one are not measured.`,
            ]),
        `WebGL 2 drawn by a graphics card: ${drawnInSoftware(card) ? "no, in software" : "yes"} (${card})`,
        `Judge's step (0 is the finest): ${watched.steps[0]} at the first picture, ${stepBefore} before the rows, ${stepAfter} after them`,
        `The graphics card timed: ${record.timed ? "yes" : "no, this browser has no timer for it"}`,
        `Screen kept awake: ${lock ? "yes" : "no, the browser did not allow it"}`,
        `Page: navbar ${document.querySelector(".navbar")?.getAttribute("data-open") === "true" ? "open" : "drawn in"}, sentence of a first visit ${document.querySelector(".gallery[data-first]") ? "shown" : "not shown"}`,
      ],
      device: await describeDevice(1000 / interval),
      visit: [
        `First picture: ${(at / 1000).toFixed(1)} s after opening the page, ${(sinceArrival(at) / 1000).toFixed(1)} s after the page began to arrive`,
        `Frames a second, each second for ${Math.round(watched.seconds)} s: ${watched.rates.join(", ")}`,
        `Late frames in that time: ${late.late} (${late.missed} screen frames missed), longest ${Math.round(late.longest)} ms${late.share ? `, ${late.marked} of them after a new video picture (${Math.round(late.share * 100)}% of frames had one)` : ""}`,
      ],
      rows,
      notes: [
        "Each row is the gallery's canvas, drawn by its own code, with one thing changed. Neither judge of the frame rate takes a step while the rows run.",
        "The shipped canvas drifts once it has been left alone for 6 s; a row at rest holds that drift on from its start.",
        `A gliding row takes the room a panel across and half a row down, and back, in ${PERIOD} s: the same way from the same place in every such row.`,
        `A late frame is a gap of one and a half screen frames or more; here a screen frame is ${interval.toFixed(1)} ms.`,
        "Processor ms is the time of the canvas's work in a frame it drew, its tweens included and uploads apart. A browser that draws in another process, as Safari does, keeps that process's time and the card's out of it: the rows are the proof.",
        "A video's frames are the browser's own count; a video that went away during a row is not counted.",
        "The progress box at the lower edge is on the screen in every row.",
      ],
    };
    // A moment for the last row's change to be taken back before the results lie over it.
    await unlessHalted(sleep(100), halt.signal);
    if (!halt.signal.aborted) panel.results(asText(report), ...galleryView(panel.make, report));
  } catch (error) {
    if (signal.aborted) return;
    if (halt.signal.aborted) panel.spoiled(String(halt.signal.reason));
    else {
      console.error(error);
      panel.stopped("The run stopped", String(error));
    }
  } finally {
    halt.abort("The run is over.");
    // All as it was, whether or not the run gave figures.
    if (held && window.__rupaBench === held) held.set();
    record?.restore();
    play.restore();
    void lock?.release();
  }
}
