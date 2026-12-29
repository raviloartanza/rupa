import { afterEach, describe, expect, it, vi } from "vitest";
import { watchSurroundings } from "./halt";
import { measureRows, travel, type Pace } from "./run";

const QUICK: Pace = { settle: 0, settleFrames: 0, length: 0, lengthFrames: 1, watch: 0, home: 1, journey: 30 };

/** A story of three screens of 800 px on a page that cannot go further down than `reach`. */
function story(reach: number) {
  const window = Object.assign(new EventTarget(), {
    scrollY: 0,
    devicePixelRatio: 2,
    matchMedia: () => ({ matches: false }),
    scrollTo: ({ top }: { top: number }) => void (window.scrollY = Math.min(top, reach)),
  });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible", documentElement: {} }));
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
  vi.stubGlobal("requestAnimationFrame", (done: (now: number) => void) => setTimeout(() => done(performance.now()), 0));
  const screens = [0, 800, 1600].map((top) => ({ getBoundingClientRect: () => ({ top: top - window.scrollY }) }));
  const container = { clientWidth: 390, clientHeight: 800, dataset: {}, querySelector: () => null, closest: (of: string) => (of === "[data-story]" ? { querySelectorAll: () => screens } : null) };
  return container as unknown as HTMLElement;
}

describe("the rows at the stations of a story", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("say where the page never stood at theirs, and the run goes on", async () => {
    const container = story(800);
    const halt = new AbortController();
    const load = async () => ({ tokenNames: [], mount: async () => ({ seek: () => {}, dispose: () => {} }) });
    const probe = { seen: { passes: false, samples: 0, dof: false, bloom: false }, switches: {}, restore: () => {} };
    const { rows, journey, scroll } = await measureRows(container, load as never, "/files/x/", probe as never, QUICK, 60, halt.signal, watchSurroundings(container, halt), () => {});

    const row = (name: string) => rows.find((each) => each.name === name)!;
    expect(row("At rest at station 1").failed).toBeUndefined();
    expect(row("At rest at station 2").failed).toBe("the page never stood at this station: it stayed 800 px from it");
    expect(row("As shipped, again").failed).toBeUndefined();
    expect(row("As shipped, again").rate).toBeGreaterThan(0);
    expect(journey).toBeDefined();
    expect(scroll).toBe("The run moved the page itself, which stood at most 800 px from where it was asked to be.");
  });
});

describe("the slow scroll through a story", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("tells of each frame the station the page really stood at", async () => {
    const container = story(800);
    const halt = new AbortController();
    const steps = await travel([0, 800, 1600], 40, halt.signal, watchSurroundings(container, halt), () => {});
    expect(steps.length).toBeGreaterThan(0);
    expect(Math.max(...steps.map((step) => step.station))).toBeLessThanOrEqual(1);
  });
});
