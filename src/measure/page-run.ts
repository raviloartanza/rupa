// The measuring run of a theme without a scene: its own page, at rest and used as a visitor
// uses it, its script running as it does for them. What the pointer moves over and what is
// pressed is the theme's to say (Theme.run). Nothing is sent anywhere.
import type { Theme } from "../engine/types";
import { describeDevice, matches } from "./device";
import { rateOf, spread, type Spread } from "./figures";
import { lateness } from "./frames";
import { nextFrame, unlessHalted, watchSurroundings } from "./halt";
import { columns, createPanel, list, type Make } from "./panel";
import { sample, type Sampling } from "./sample";

export type PagePace = Sampling & {
  /** How long the slow scroll to the end of the page takes. */
  journey: number;
};
const PACE: PagePace = { settle: 500, settleFrames: 8, length: 3000, lengthFrames: 10, journey: 15_000 };

export type PageRow = {
  name: string;
  frames?: number;
  rate?: number;
  frame?: Spread;
  /** Frames that took more than one and a half of the screen's own time, and the longest frame. */
  late?: number;
  longest?: number;
  /** The look had made itself cheaper by the end of the row (`data-lean` on the root). */
  lean?: boolean;
  failed?: string;
};
export type PageReport = { title: string; device: [string, string][]; rows: PageRow[]; notes: string[] };
export type Run = NonNullable<Theme["run"]>;

function figuresOf(name: string, gaps: number[], interval: number): PageRow {
  const { late, longest } = lateness(gaps, interval, []);
  return { name, frames: gaps.length, rate: rateOf(gaps), frame: spread(gaps), late, longest, lean: document.documentElement.hasAttribute("data-lean") };
}

/** The pointer's path over a box, out to near its edges and never past them: `step` counts frames. */
function pointAt(element: Element, type: string, step: number) {
  const { left, top, width, height } = element.getBoundingClientRect();
  const clientX = left + width * (0.5 + 0.45 * Math.sin(step / 35));
  const clientY = top + height * (0.5 + 0.35 * Math.sin(step / 26));
  element.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, clientY, pointerType: matches("(pointer: coarse)") ? "touch" : "mouse" }));
}

const missing = (selector: string) => `nothing on the page matches ${selector}`;

/** The four rows, in turn. `idle` is the screen's own rate. */
export async function pageRows(run: Run, pace: PagePace, idle: number, halt: AbortSignal, page: ReturnType<typeof watchSurroundings>, progress: (done: number, what: string) => void): Promise<PageRow[]> {
  const interval = 1000 / idle;
  const rows: PageRow[] = [];
  const touch = matches("(pointer: coarse)");
  const names = ["At rest in the hero", `${touch ? "Finger" : "Pointer"} moving over the hero`, "Another view, and back", "One slow scroll to the end"];
  const begin = (i: number) => progress(i / names.length, `${i + 1} of ${names.length}: ${names[i]}`);

  begin(0);
  rows.push(figuresOf(names[0], await sample(pace, halt, () => {}), interval));

  begin(1);
  const pointed = document.querySelector(run.point);
  if (!pointed) rows.push({ name: names[1], failed: missing(run.point) });
  else {
    let step = 0;
    rows.push(figuresOf(names[1], await sample(pace, halt, () => pointAt(pointed, "pointermove", step++)), interval));
    pointAt(pointed, "pointercancel", step); // lets go, as a finger lifted does
  }

  begin(2);
  const gaps: number[] = [];
  let failed: string | undefined;
  for (const selector of run.press) {
    // Looked up at its turn: a press can bring the next key with it.
    const key = document.querySelector<HTMLElement>(selector);
    if (!key) {
      failed = missing(selector);
      break;
    }
    let pressed = false;
    // Pressed in a counted frame, so that what the press itself costs is among the figures.
    gaps.push(...(await sample({ ...pace, settle: 0, settleFrames: 0 }, halt, () => void (pressed || ((pressed = true), key.click())))));
  }
  rows.push(failed ? { name: names[2], failed } : figuresOf(names[2], gaps, interval));

  begin(3);
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const scrolled: number[] = [];
  const began = await unlessHalted(nextFrame(), halt);
  let last = began;
  for (let way = 0; way < 1; ) {
    way = Math.min(1, (last - began) / pace.journey);
    page.scroll(end * way);
    const now = await unlessHalted(nextFrame(), halt);
    scrolled.push(now - last);
    last = now;
  }
  rows.push(figuresOf(names[3], scrolled, interval));
  return rows;
}

const HEADINGS = ["What is done", "Frames a second", "Frame ms (middle / worst 1 in 20)", "Late frames", "Longest ms"];

function cells({ rate, frame, late, longest, frames, lean }: PageRow) {
  return [
    `${Math.round(rate!)}${lean ? " (the look lightened itself)" : ""}`,
    `${frame!.median.toFixed(1)} / ${frame!.worst.toFixed(1)}`,
    `${late} of ${frames}`,
    String(Math.round(longest!)),
  ];
}

export const pageText = ({ title, device, rows, notes }: PageReport): string =>
  [
    `Rupa page measure: ${title}`,
    "",
    "DEVICE",
    ...device.map(([name, value]) => `${name}: ${value}`),
    "",
    "FRAMES",
    HEADINGS.join(" | "),
    ...rows.map((row) => (row.failed ? `${row.name} | not measured: ${row.failed}` : [row.name, ...cells(row)].join(" | "))),
    "",
    "NOTES",
    ...notes,
  ].join("\n");

function pageView(make: Make, { device, rows, notes }: PageReport): Node[] {
  const row = (each: PageRow) => {
    const name = make("th", each.name);
    name.scope = "row";
    if (each.failed) {
      const why = make("td", `not measured: ${each.failed}`);
      why.colSpan = HEADINGS.length - 1;
      return make("tr", undefined, name, why);
    }
    return make("tr", undefined, name, ...cells(each).map((cell) => make("td", cell)));
  };
  const table = make("table", undefined, columns(make, ["What is done", "fps", "Frame ms", "Late", "Longest ms"]), make("tbody", undefined, ...rows.map(row)));
  const wide = make("div", undefined, table);
  wide.className = "wide";
  return [
    make("h2", "Frames"),
    make("p", "Times are in milliseconds: the middle one, then the one 1 frame in 20 took longer than."),
    wide,
    make("h2", "This device"),
    list(make, device.map(([name, value]) => `${name}: ${value}`)),
    make("h2", "How to read the figures"),
    list(make, notes),
  ];
}

/** `rest` holds the theme's script still, and lets it run again. */
export async function measurePage(run: Run, { slug, signal, rest }: { slug: string; signal: AbortSignal; rest: (still: boolean) => void }) {
  const panel = createPanel("Measuring this page", "Keep this tab in front and leave the window as it is: about half a minute. The page moves and scrolls by itself while it runs: that is meant.");
  signal.addEventListener("abort", () => panel.remove());
  const pace = { ...PACE, ...(window.rupaMeasure as Partial<PagePace> | undefined) };
  history.scrollRestoration = "manual";
  document.documentElement.style.overflow = "hidden";
  window.scrollTo(0, 0);

  const halt = new AbortController();
  signal.addEventListener("abort", () => halt.abort("The page was left."), { once: true });
  const watcher = watchSurroundings(document.documentElement, halt);
  try {
    panel.progress(0, "Reading the screen's own frame rate.");
    rest(true);
    const idle = 1000 / spread(await sample({ ...pace, length: pace.length / 2 }, halt.signal, () => {}))!.median;
    rest(false);
    const rows = await pageRows(run, pace, idle, halt.signal, watcher, (done, what) => panel.progress(0.05 + done * 0.95, what));
    watcher.scroll(0);
    const report: PageReport = {
      title: `${slug}, ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      device: await describeDevice(idle),
      rows,
      notes: [
        "The page as a visitor gets it, its script running. The pointer and the presses are the run's own, made as events: a finger on glass also costs what the browser does to follow it.",
        `Frames a second stop at the screen's own rate, here about ${Math.round(idle)}. A frame is late when it took more than one and a half of the screen's own.`,
        "This is the frame alone: the theme's page around it, its dock, and its preview video are not running.",
      ],
    };
    if (!halt.signal.aborted) panel.results(pageText(report), ...pageView(panel.make, report));
  } catch (error) {
    if (signal.aborted) return;
    if (halt.signal.aborted) panel.spoiled(String(halt.signal.reason));
    else {
      console.error(error);
      panel.stopped("The run stopped", String(error));
    }
  } finally {
    halt.abort("The run is over.");
  }
}
