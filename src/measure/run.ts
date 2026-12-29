// The measuring page of a frame (/frame/<slug>?measure, on a staging address only). It first
// starts the scene as the real page does and watches the judge of the frame rate; then it
// draws the scene at rest, one row after another, each with one thing changed from outside.
// Nothing is sent anywhere. Only that page loads this.
import type { Theme } from "../engine/types";
import { drawnInSoftware, thisDevice } from "../frame/capability.js";
import { readTokens, startScene } from "../frame/start-scene.js";
import type { Scene, SceneModule } from "../themes/modules";
import { describeDevice, matches, savesData, sinceArrival, webglName } from "./device";
import { rateOf, spread } from "./figures";
import { nextFrame, sleep, unlessHalted, watchSurroundings } from "./halt";
import { createPanel } from "./panel";
import { plan, type Config, type Found } from "./plan";
import { deviceOf, holdShadows, reach, shadowsOf, type Device } from "./probe";
import { asText, journeyLines, visitLines, type Report, type Row, type Step, type Visit } from "./report";
import { measurePage } from "./page-run";
import { sample, type Sampling } from "./sample";
import { sceneView } from "./scene-view";

/** How long each part lasts, in milliseconds and frames. */
export type Pace = Sampling & {
  /** How long the first start is watched. */
  watch: number;
  /** Frames a lamp that turned is given to come home, and a camera to come to a station. */
  home: number;
  /** How long the slow scroll through the story takes each way. */
  journey: number;
};
const PACE: Pace = { settle: 500, settleFrames: 8, length: 1500, lengthFrames: 10, watch: 10_000, home: 20, journey: 8000 };

declare global {
  interface Window {
    /** A shorter pace, for the tests. */
    rupaMeasure?: Partial<Pace>;
  }
}

/** A frame that took this much over the screen's own time still counts as keeping to it. */
const AT_LIMIT = 1.15;

const LOST = "The graphics device was lost";

type Probe = ReturnType<typeof reach>;

/** Why the real page would show the still here. */
function refusal() {
  if (savesData()) return "data saver is on";
  if (matches("(forced-colors: active)")) return "the system forces its colours";
  return "this browser draws WebGL in software, or not at all";
}

/** The scene started as the real page starts it, with the judge at work, and watched. */
async function visitor(container: HTMLElement, load: () => Promise<SceneModule>, files: string, probe: Probe, watch: number, halt: AbortSignal): Promise<Visit> {
  if (matches("(prefers-reduced-motion: reduce)")) return { none: "Reduced motion is on: the real page draws one still frame here and judges nothing." };
  if (!thisDevice()) return { none: `The real page shows the still here and starts no scene: ${refusal()}.` };

  const blocks: { at: number; ms: number }[] = [];
  const tells = globalThis.PerformanceObserver?.supportedEntryTypes?.includes("longtask");
  const listening = tells ? new PerformanceObserver((list) => blocks.push(...list.getEntries().map((entry) => ({ at: entry.startTime, ms: entry.duration })))) : undefined;
  listening?.observe({ type: "longtask", buffered: true });

  const taken: { step: number; when: number; rate: number; back?: boolean }[] = [];
  const rates: { rate: number; step: number }[] = [];
  let built = 0;
  let asked = 0;
  let stages: [string, number][] = [];
  let last = 0;
  let failure = "it gave no reason";
  let card: Device | undefined;
  const watched = async (): Promise<SceneModule> => {
    const code = await load();
    return {
      ...code,
      mount: async (...args) => {
        const began = performance.now();
        const scene = await code.mount(...args).catch((error) => {
          failure = String(error);
          throw error;
        });
        built = performance.now() - began;
        asked = sinceArrival(began);
        stages = performance.getEntriesByType("measure").flatMap(({ name, duration }): [string, number][] => (name.startsWith("scene ") ? [[name.slice(6), duration]] : []));
        card = probe.seen.renderer && deviceOf(probe.seen.renderer);
        const told = (step: number, run: () => void, back?: boolean) => () => {
          taken.push({ step, when: performance.now(), rate: last, back });
          run();
        };
        scene.steps = scene.steps?.map(({ take, undo }, i) => ({ take: told(i + 1, take), undo: told(i + 1, undo, true) }));
        return scene;
      },
    };
  };
  const view = startScene(container, watched, {
    files,
    onRate: (rate, step) => {
      last = rate;
      rates.push({ rate, step });
    },
  });
  try {
    if (!(await unlessHalted(view.ready, halt))) return { none: `No scene started: ${failure}` };
    const start = await unlessHalted(nextFrame(), halt);
    const first = performance.now();
    const frames: { at: number; ms: number }[] = [];
    for (let before = start; before - start < watch; ) {
      const now = await unlessHalted(nextFrame(), halt);
      frames.push({ at: before - start, ms: now - before });
      before = now;
    }
    if (card?.lost()) return { none: `${LOST} while the scene was watched: there is nothing to tell of this start.` };
    return { first, arrived: sinceArrival(first), built, asked, stages, steps: taken.map(({ when, ...step }) => ({ ...step, at: when - first })), rates, frames, watched: watch, blocks: tells ? blocks : undefined };
  } finally {
    listening?.disconnect();
    view.dispose();
  }
}

/** What the rows found of the scene's own drawing. */
type Drawing = { drawn: string; card: Device | undefined; ratio: number; canvas: string };

const sceneDevice = (idle: number, scene: Drawing | undefined) => {
  const adapter = scene?.card?.adapter;
  return describeDevice(idle, {
    named: adapter ? [["Graphics card, as WebGPU names it", [adapter.vendor, adapter.architecture, adapter.description, adapter.isFallbackAdapter ? "software fallback" : ""].filter(Boolean).join(" / ") || "not named"]] : [],
    drawing: scene ? [["Scene drawn with", scene.drawn], ["Graphics card timing", scene.card?.timer ? "yes" : "not available here"]] : [],
    canvas: scene ? [["Scene canvas at step 0", `${scene.canvas} device pixels, pixel ratio ${Math.round(scene.ratio * 100) / 100}`]] : [],
    form: [["Form of the scene", matches("(max-width: 767px)") ? "lite (window under 768 px)" : "full"]],
  });
};

/** Where each screen of the story the scene follows stands, the hero at the top; none without a story. */
function screensOf(container: HTMLElement) {
  const screens = [...(container.closest("[data-story]")?.querySelectorAll(":scope > section") ?? [])];
  return screens.map((screen) => screen.getBoundingClientRect().top - screens[0].getBoundingClientRect().top);
}

/** One slow scroll from the hero to the end of the story and back, at one speed, each frame drawn
    as the clock of the page says. */
export async function travel(tops: number[], each: number, halt: AbortSignal, page: ReturnType<typeof watchSurroundings>, seek: (seconds: number) => void) {
  const end = tops.at(-1)!;
  /** The station the page stands at, between two of them as a part. */
  const station = (top: number) => {
    const from = Math.max(0, tops.findLastIndex((at, i) => at <= top && i < tops.length - 1));
    return Math.min(tops.length - 1, Math.max(0, from + (top - tops[from]) / (tops[from + 1] - tops[from])));
  };
  const steps: Step[] = [];
  const began = await unlessHalted(nextFrame(), halt);
  let last = began;
  let drawn: Omit<Step, "ms"> | undefined;
  for (;;) {
    const now = await unlessHalted(nextFrame(), halt);
    if (drawn) steps.push({ ms: now - last, ...drawn });
    last = now;
    const way = (now - began) / each;
    if (way >= 2) return steps;
    const top = end * (way < 1 ? way : 2 - way);
    page.scroll(top);
    seek(now / 1000);
    // Where the page really stands, which is not always where it was just asked to be.
    drawn = { station: station(page.where()), back: way >= 1 };
  }
}

/** Every row, each drawn by the scene's own `seek`: the judge is not at work, so no step is taken.
    `used`: what a theme names to be pressed, and its page's own script, which moves only meanwhile. */
export async function measureRows(container: HTMLElement, load: () => Promise<SceneModule>, files: string, probe: Probe, pace: Pace, idle: number, halt: AbortSignal, page: ReturnType<typeof watchSurroundings>, progress: (done: number, what: string) => void, used?: { run: NonNullable<Theme["run"]>; rest: (still: boolean) => void }) {
  let scene: Scene | undefined;
  let card: Device | undefined;
  let clock = 0;
  const canvas = () => container.querySelector("canvas");
  const size = () => (canvas() ? `${canvas()!.width}x${canvas()!.height}` : "no canvas");
  // Each drawing is the next sixtieth of a second, whatever the screen: what moves, moves in every one.
  const draw = (turning?: boolean) => {
    clock += 1 / 60;
    if (turning) container.dataset.turn = String(Math.sin(clock * 2) * 0.8);
    scene!.seek(clock);
  };

  try {
    const code = await unlessHalted(load(), halt);
    const build = async () => {
      probe.seen.renderer = undefined;
      const made = code.mount(container, readTokens(code.tokenNames), { files });
      // A run that stops while a scene is being built still takes it down once it is there.
      made.then((late) => halt.aborted && late.dispose(), () => {});
      scene = await unlessHalted(made, halt);
      card = probe.seen.renderer && deviceOf(probe.seen.renderer);
      // The first frames: the size settles, and each pass shows itself.
      await sample({ settle: 0, settleFrames: 0, length: 0, lengthFrames: 3 }, halt, () => draw());
    };
    await build();

    const { renderer } = probe.seen;
    const element = canvas();
    const tops = screensOf(container);
    const ratio = renderer?.getPixelRatio() ?? (element?.clientWidth ? element.width / element.clientWidth : 1);
    const drawn = card ? (card.isWebGPU ? "WebGPU" : "WebGL 2") : element?.getContext("webgl2") ? "WebGL 2" : "not known";
    const device = { drawn, card, ratio, canvas: size() };
    const found: Found = {
      ratio,
      screen: window.devicePixelRatio,
      renderer: !!renderer,
      passes: probe.seen.passes,
      dof: probe.seen.dof,
      bloom: probe.seen.bloom,
      samples: (probe.seen.passes ? probe.seen.samples : renderer?.samples) ?? 0,
      shadows: shadowsOf(probe.seen.scene).length > 0,
      turns: "turn" in container.dataset,
      calm: matches("(prefers-reduced-motion: reduce)"),
      steps: scene!.steps?.length ?? 0,
      stations: tops.length || 1,
      timer: !!card?.timer,
      pressed: !!used,
      guided: container.closest("[data-page]")?.querySelector("#guide") !== null,
    };
    /** Takes the page to a screen of the story, waits until it stands there, and gives the camera
        the time to come. False where the page never got there. */
    const stand = async (station: number) => {
      const there = await page.stand(tops[station]);
      await sample({ settle: 0, settleFrames: 0, length: 0, lengthFrames: pace.home }, halt, () => scene!.seek((clock += 0.1)));
      return there;
    };

    const measureRow = async (config: Config): Promise<Row> => {
      if (config.fresh) {
        scene?.dispose();
        scene = undefined;
        Object.assign(probe.switches, found.passes ? { passSamples: config.fresh.samples } : { screenSamples: config.fresh.samples });
        await build();
      }
      // A row is timed only where the page really stands: at its station, else at the top.
      const at = config.station ?? 0;
      if (tops.length > 1 && !(await stand(at))) return { name: config.name, canvas: "", standIn: !!config.standIn, failed: `the page never stood at this station: it stayed ${Math.round(Math.abs(page.where() - tops[at]))} px from it` };
      // What is still queued from the row before would be timed as this row's.
      await unlessHalted(card?.drain() ?? Promise.resolve(), halt);
      // A lost device draws nothing, fast: no figure of it is worth anything.
      const hollow = (): Row => ({ name: config.name, canvas: "", standIn: !!config.standIn, failed: LOST.toLowerCase() });
      if (card?.lost()) return hollow();
      const renderer = probe.seen.renderer;
      const timer = card?.timer;
      Object.assign(probe.switches, { off: config.off, direct: config.direct });
      if (config.ratio) renderer!.setPixelRatio(config.ratio);
      const turn = container.dataset.turn;
      const release = config.oldShadow ? holdShadows(shadowsOf(probe.seen.scene)) : undefined;
      if (config.steps) scene!.steps!.forEach((step) => step.take());

      const errors = card?.errors() ?? 0;
      const times: number[] = [];
      const pending: Promise<void>[] = [];
      let calls: number | undefined;
      // A press each second and a half, or a window of the guide each second, at sixty frames of one.
      let frame = 0;
      const act = (counted: boolean) => {
        if (!counted) return;
        if (config.press && frame % 90 === 0) document.querySelector<HTMLElement>(used!.run.press[(frame / 90) % used!.run.press.length])?.click();
        if (config.guide) page.scroll(page.where() + window.innerHeight / 60);
        frame++;
      };
      const guide = config.guide ? document.querySelector("#guide") : undefined;
      if (guide === null) return { name: config.name, canvas: "", standIn: false, failed: "the page has no guide" };
      if (guide) await page.stand(guide.getBoundingClientRect().top + window.scrollY);
      if (config.press) used!.rest(false);

      const frames = (draws: number, shorter = 1) =>
        sample({ ...pace, settle: pace.settle * shorter, length: pace.length * shorter }, halt, (counted) => {
          act(counted);
          const timed = counted ? timer : undefined;
          timed?.begin();
          try {
            for (let i = 0; i < draws; i++) draw(config.turning);
          } finally {
            if (timed) pending.push(timed.end().then((time) => void (time && times.push(time.delta))));
          }
          const counts = probe.seen.renderer?.info.render;
          if (counted && counts) calls = Math.round(counts.drawCalls);
        });

      try {
        const gaps = await frames(config.draws ?? 1);
        // The card's figures are read back a few frames late.
        if (timer) {
          await sample({ settle: 0, settleFrames: 0, length: 0, lengthFrames: 5 }, halt, () => draw(config.turning));
          await unlessHalted(Promise.race([Promise.all(pending), sleep(1000)]), halt);
        }
        const frame = spread(gaps);
        // Without a timer, a row at the screen's own rate hides its cost: several drawings a frame show it.
        let drawing: Row["drawing"];
        const interval = 1000 / idle;
        if (!timer && frame && frame.median <= interval * AT_LIMIT) {
          const four = spread(await frames(4, 0.5))!.median;
          drawing = { ms: four / 4, under: four <= interval * AT_LIMIT };
        }
        if (card?.lost()) return hollow();
        return {
          name: config.name,
          canvas: size(),
          rate: rateOf(gaps),
          frame,
          gpu: spread(times),
          drawing,
          calls,
          standIn: !!config.standIn,
          note: (card?.errors() ?? 0) > errors ? "drawn with errors: trust no figure here" : undefined,
        };
      } finally {
        // Whether or not the row gave figures, the next one starts from the shipped scene.
        release?.();
        if (config.ratio) renderer!.setPixelRatio(ratio);
        Object.assign(probe.switches, { off: undefined, direct: false });
        if (config.press) used!.rest(true);
        if (config.guide) await page.stand(tops[0] ?? 0);
        if (config.turning) {
          // Home again before the next row, or its shadow would still be redrawn: a tenth of a
          // second of the scene's time a frame.
          container.dataset.turn = turn;
          await sample({ settle: 0, settleFrames: 0, length: 0, lengthFrames: pace.home }, halt, () => scene!.seek((clock += 0.1)));
        }
      }
    };

    const list = plan(found);
    const rows: Row[] = [];
    for (const [i, config] of list.entries()) {
      progress(i / list.length, `${i + 1} of ${list.length}: ${config.name}`);
      try {
        rows.push(await measureRow(config));
      } catch (error) {
        if (halt.aborted) throw error;
        console.error(error);
        rows.push({ name: config.name, canvas: "", standIn: !!config.standIn, failed: String(error) });
      }
    }
    // The last row may have built the scene anew with one thing changed: the scroll is the shipped one's.
    let journey: string[] | undefined;
    if (tops.length > 1 && !found.calm && scene) {
      progress(1, "One slow scroll through the story, to its end and back.");
      if (list.some((config) => config.fresh)) {
        scene.dispose();
        scene = undefined;
        Object.assign(probe.switches, { passSamples: undefined, screenSamples: undefined });
        await build();
      }
      await stand(0);
      const steps = await travel(tops, pace.journey, halt, page, (seconds) => scene!.seek(seconds));
      page.scroll(0);
      journey = journeyLines(steps, 1000 / idle, tops.length);
    }
    const scroll = tops.length > 1 ? `The run moved the page itself, which stood at most ${Math.round(page.strayed())} px from where it was asked to be.` : undefined;
    return { rows, journey, scroll, device, standIns: list.filter((config) => config.standIn) };
  } finally {
    scene?.dispose();
  }
}

function explain(idle: number, timed: boolean, standIns: Config[]) {
  return [
    "A station is a screen of the story: the camera at rest there, the page's words beside it. A frame of the slow scroll is late when it took more than one and a half of the screen's own.",
    "Each row is the shipped scene, drawn by its own code, with one thing changed from outside. A pass that is switched off is not drawn; its last picture is still read, at the same cost.",
    ...standIns.map((config) => `${config.name} (stand-in): ${config.standIn}.`),
    `Frames a second stop at the screen's own rate, here about ${Math.round(idle)}. A row at that rate may have room to spare.`,
    timed
      ? "Card ms runs from the start of the first pass to the end of the last. A graphics card with little to do slows itself down, so a light row can read higher than at full speed. Browsers round the figure."
      : "This browser cannot time the graphics card. A row that reached the screen's rate was drawn again 4 times a frame: its time is that frame time divided by 4, the processor's share included.",
    "This is the frame alone: the theme's page around it, its dock, and its preview video are not running.",
    "The first frame is timed twice: from the opening of this page, which counts the time a password takes to type, and from the moment the page began to arrive. What the browser already holds from an earlier run makes it come sooner.",
  ];
}

/** `run` and `rest` are for a theme without a scene, whose page is measured instead; a theme with
    a scene that gives `run` has two rows more, one as its page is pressed and one down its guide. */
export async function measure(container: HTMLElement | null, load: (() => Promise<SceneModule>) | undefined, { slug, files, signal, run, rest }: { slug: string; files: string; signal: AbortSignal; run?: Theme["run"]; rest?: (still: boolean) => void }) {
  if (signal.aborted) return;
  if (!load && run) return measurePage(run, { slug, signal, rest: rest ?? (() => {}) });
  // A scene that follows a story is measured at each of its screens.
  const moves = !!container && screensOf(container).length > 1;
  const panel = createPanel("Measuring this scene", `Keep this tab in front and leave the window as it is: about a minute and a half.${moves ? " The page scrolls by itself while it runs: that is meant." : ""}`);
  signal.addEventListener("abort", () => panel.remove());
  if (!container || !load) return panel.stopped("Nothing to measure", "This theme has no scene.");

  const pace = { ...PACE, ...window.rupaMeasure };
  // The page stays where it is, as the camera follows the scroll.
  history.scrollRestoration = "manual";
  document.documentElement.style.overflow = "hidden";
  window.scrollTo(0, 0);

  const halt = new AbortController();
  signal.addEventListener("abort", () => halt.abort("The page was left."), { once: true });
  const watcher = watchSurroundings(container, halt);

  const probe = reach();
  try {
    panel.progress(0, "Starting the scene as a visitor gets it, and watching it for 10 seconds.");
    const visit = await unlessHalted(visitor(container, load, files, probe, pace.watch, halt.signal), halt.signal);
    panel.progress(0.3, "Reading the screen's own frame rate.");
    const idle = 1000 / spread(await sample({ ...pace, settleFrames: 2, length: pace.length / 2 }, halt.signal, () => {}))!.median;
    // Drawn by the processor, a row would take minutes and tell nothing but that.
    const software = drawnInSoftware(webglName());
    const { rows, journey, scroll, device, standIns } = software
      ? { rows: [], journey: undefined, scroll: undefined, device: undefined, standIns: [] }
      : await measureRows(container, load, files, probe, pace, idle, halt.signal, watcher, (done, what) => panel.progress(0.3 + done * 0.65, what), run && rest && { run, rest });
    const report: Report = {
      title: `${slug}, ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      device: await sceneDevice(idle, device),
      visit: visitLines(visit),
      rows,
      journey,
      scroll,
      unmeasured: software ? "this browser draws in software, so no graphics card is at work here. Check that hardware acceleration is on, then measure again." : undefined,
      notes: software ? [] : explain(idle, !!device?.card?.timer, standIns),
    };
    if (!halt.signal.aborted) panel.results(asText(report), ...sceneView(panel.make, report));
  } catch (error) {
    if (signal.aborted) return;
    if (halt.signal.aborted) panel.spoiled(String(halt.signal.reason));
    else {
      console.error(error);
      panel.stopped("The run stopped", String(error));
    }
  } finally {
    halt.abort("The run is over.");
    probe.restore();
  }
}
