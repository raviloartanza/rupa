import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBreath } from "./breath";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function navbar(small = false) {
  const said: boolean[] = [];
  const breath = createBreath((open) => said.push(open), small);
  return { breath, said, open: () => said.at(-1) ?? true };
}
const wait = (ms: number) => vi.advanceTimersByTime(ms);

describe("the navbar", () => {
  it("is open on arrival and shrinks after 4 seconds", () => {
    const { open } = navbar();
    wait(3900);
    expect(open()).toBe(true);
    wait(200);
    expect(open()).toBe(false);
  });

  it("arrives small where, open, it would cover the canvas, and opens to what calls it", () => {
    const { breath, said, open } = navbar(true);
    expect(said).toEqual([false]);
    wait(60_000);
    expect(said).toEqual([false]);
    breath.open();
    wait(60_000);
    expect(open()).toBe(true);
    breath.close();
    expect(open()).toBe(false);
  });

  it("shrinks at the canvas's first movement", () => {
    const { breath, open } = navbar();
    breath.move();
    expect(open()).toBe(false);
  });

  it("opens for a pointer that comes near, and shrinks 900 ms after it has left", () => {
    const { breath, open } = navbar();
    wait(5000);
    breath.hold("near", true);
    expect(open()).toBe(true);
    wait(60_000);
    expect(open()).toBe(true);
    breath.hold("near", false);
    wait(800);
    expect(open()).toBe(true);
    wait(200);
    expect(open()).toBe(false);
  });

  it("stays while anything still holds it", () => {
    const { breath, open } = navbar();
    breath.hold("near", true);
    breath.hold("focus", true);
    breath.hold("near", false);
    wait(5000);
    expect(open()).toBe(true);
    breath.hold("focus", false);
    wait(1000);
    expect(open()).toBe(false);
  });

  it("starts its 900 ms again when the pointer comes back within them", () => {
    const { breath, open } = navbar();
    breath.hold("near", true);
    breath.hold("near", false);
    wait(600);
    breath.hold("near", true);
    breath.hold("near", false);
    wait(600);
    expect(open()).toBe(true);
  });

  it("shrinks at once when the canvas is dragged, wherever the pointer and the focus are", () => {
    const { breath, open } = navbar();
    breath.hold("near", true);
    breath.hold("focus", true);
    breath.drag();
    expect(open()).toBe(false);
    // And opens again when either comes anew.
    breath.hold("near", true);
    expect(open()).toBe(true);
  });

  it("never shrinks while a menu is open or the search holds the focus", () => {
    for (const what of ["menu", "search"] as const) {
      const { breath, open } = navbar();
      breath.hold(what, true);
      breath.drag();
      breath.move();
      breath.close();
      wait(60_000);
      expect(open(), what).toBe(true);
      breath.hold(what, false);
      wait(1000);
      expect(open(), what).toBe(false);
    }
  });

  it("opens on a tap or the key /, and stays until it is closed", () => {
    const { breath, open } = navbar();
    wait(5000);
    breath.open();
    wait(60_000);
    expect(open()).toBe(true);
    breath.close();
    expect(open()).toBe(false);
  });

  it("on a tablet and a phone stays open when a menu or the search lets go: a tap or a drag closes it", () => {
    const { breath, open } = navbar(true);
    breath.open();
    for (const what of ["menu", "search"] as const) {
      breath.hold(what, true);
      breath.hold(what, false);
      wait(60_000);
      expect(open(), what).toBe(true);
    }
    // What the canvas's first movement does on a laptop is a drag's to do here.
    breath.open();
    breath.move();
    expect(open()).toBe(true);
    breath.drag();
    expect(open()).toBe(false);
  });

  it("says nothing once it is gone", () => {
    const { breath, said } = navbar();
    breath.dispose();
    wait(10_000);
    expect(said).toEqual([]);
  });
});
