import { afterEach, describe, expect, it, vi } from "vitest";
import { watchSurroundings } from "./halt";
import { pageRows, pageText } from "./page-run";

const QUICK = { settle: 0, settleFrames: 0, length: 0, lengthFrames: 3, journey: 30 };

/** A page of 2400 px in a window of 800, with a word to point at and two keys that turn it. */
function page(keys = ["#there", "#back"]) {
  const pressed: string[] = [];
  const pointed: { x: number; y: number; type: string }[] = [];
  const window = Object.assign(new EventTarget(), {
    scrollY: 0,
    innerHeight: 800,
    devicePixelRatio: 2,
    matchMedia: () => ({ matches: false }),
    scrollTo: ({ top }: { top: number }) => void (window.scrollY = Math.min(top, 1600)),
  });
  const word = {
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 300, height: 100 }),
    dispatchEvent: (event: { type: string; clientX: number; clientY: number }) => void pointed.push({ x: event.clientX, y: event.clientY, type: event.type }),
  };
  const document = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    documentElement: { scrollHeight: 2400, hasAttribute: () => false },
    querySelector: (selector: string) => (selector === "#word" ? word : keys.includes(selector) ? { click: () => void pressed.push(selector) } : null),
  });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);
  vi.stubGlobal("PointerEvent", class { constructor(public type: string, given: object) { Object.assign(this, given); } });
  vi.stubGlobal("requestAnimationFrame", (done: (now: number) => void) => setTimeout(() => done(performance.now()), 0));
  return { window, pressed, pointed, element: { clientWidth: 390, clientHeight: 800 } as HTMLElement };
}

const run = { point: "#word", press: ["#there", "#back"] };

async function measured(given = run, at = page()) {
  const halt = new AbortController();
  const rows = await pageRows(given, QUICK, 60, halt.signal, watchSurroundings(at.element, halt), () => {});
  return { rows, ...at };
}

describe("the run of a page without a scene", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("tells the rest, the pointer, the presses, and one scroll, each with its frames", async () => {
    const { rows } = await measured();
    expect(rows.map((row) => row.name)).toEqual(["At rest in the hero", "Pointer moving over the hero", "Another view, and back", "One slow scroll to the end"]);
    for (const row of rows) {
      expect(row.failed).toBeUndefined();
      expect(row.frames).toBeGreaterThan(0);
      expect(row.rate).toBeGreaterThan(0);
      expect(row.frame!.worst).toBeGreaterThanOrEqual(row.frame!.median);
    }
  });

  it("moves the pointer inside what the theme names, presses its keys in turn, and ends at the end of the page", async () => {
    const { pointed, pressed, window } = await measured();
    expect(pointed.length).toBeGreaterThan(1);
    expect(pointed.at(-1)!.type).toBe("pointercancel"); // it lets go, as a finger lifted does
    expect(pointed.slice(0, -1).every(({ type }) => type === "pointermove")).toBe(true);
    expect(pointed.every(({ x, y }) => x >= 10 && x <= 310 && y >= 20 && y <= 120)).toBe(true);
    expect(pressed).toEqual(["#there", "#back"]);
    expect(window.scrollY).toBe(1600);
  });

  it("says which row found nothing to act on, and runs the others", async () => {
    const { rows } = await measured({ point: "#gone", press: ["#there", "#back"] });
    expect(rows[1].failed).toBe("nothing on the page matches #gone");
    expect(rows[2].failed).toBeUndefined();
    expect(rows[3].failed).toBeUndefined();
  });

  it("is told as text with every figure", async () => {
    const { rows } = await measured();
    const text = pageText({ title: "x, now", device: [["Window", "390x800"]], rows, notes: ["A note."] });
    for (const part of ["Rupa page measure: x, now", "DEVICE", "Window: 390x800", "At rest in the hero |", "One slow scroll to the end |", "NOTES", "A note."]) expect(text).toContain(part);
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });
});
