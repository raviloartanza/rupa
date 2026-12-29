// What the scene works out without a graphics card: how tall its canvas is, and how round a pane.
import { describe, expect, it } from "vitest";
import { corners, ends, led, placed, steady, texelOf, waking } from "./scene.js";

describe("which colours of the family a song leads with", () => {
  it("swaps the two main ones and never makes the pale light one of them", () => {
    expect(led([0, 1])).toEqual([0, 1, 2]);
    expect(led([1, 0])).toEqual([1, 0, 2]);
    for (const asked of [[2, 1], [2, 0], [1, 2], [7, 7], [0, 0]]) expect(led(asked)[2]).toBe(2);
    for (const asked of [[2, 1], [2, 0], [1, 2], [7, 7]]) expect(led(asked).slice(0, 2).sort()).toEqual([0, 1]);
  });
});

describe("the height the canvas is sized by", () => {
  it("keeps its height while a phone's browser bar comes and goes", () => {
    const tall = steady(undefined, { width: 390, height: 844 });
    expect(steady(tall, { width: 390, height: 750 })).toEqual(tall);
    expect(steady(tall, { width: 390, height: 844 })).toEqual(tall);
  });

  it("grows to the tallest window it has seen", () => {
    expect(steady(steady(undefined, { width: 390, height: 750 }), { width: 390, height: 844 }).height).toBe(844);
  });

  it("starts again when the width changes, or the window is made much shorter", () => {
    const tall = steady(undefined, { width: 1440, height: 900 });
    expect(steady(tall, { width: 900, height: 700 })).toEqual({ width: 900, height: 700 });
    expect(steady(tall, { width: 1440, height: 500 })).toEqual({ width: 1440, height: 500 });
  });
});

describe("the corner a pane is drawn with", () => {
  const pane = (corner: string) => ({ style: { borderRadius: "" }, corner });
  const roundOf = () => corners((element: ReturnType<typeof pane>) => element.corner);

  // A drop opened and closed between two frames has its old size again, and no observer saw the other.
  it("is read again for another size, though the size in between was never reported", () => {
    const read = roundOf(), body = pane("120px");
    expect(read(body, 390, 500)).toBe(120);
    body.corner = "44px";
    expect(read(body, 390, 176)).toBe(44);
    body.corner = "120px";
    expect(read(body, 390, 500)).toBe(120);
  });

  it("is what a script has written on the pane, at once", () => {
    const read = roundOf(), body = pane("120px");
    read(body, 390, 500);
    body.style.borderRadius = "60px";
    expect(read(body, 390, 500)).toBe(60);
  });

  it("is never more than half of a side, and a share of the shorter one when given in percent", () => {
    expect(roundOf()(pane("999px"), 200, 48)).toBe(24);
    expect(roundOf()(pane("50%"), 80, 80)).toBe(40);
  });
});

describe("how far a soft opening fades, at its head and at its foot", () => {
  // Its foot alone faded, the sharp head of the next one drew a line across the page.
  it("is the same at both where something stands above it", () => {
    expect(ends(1400, 900)).toEqual([220, 220]);
  });

  it("is nothing at the head of the page's first, which shows whole", () => {
    expect(ends(900, 0)).toEqual([0, 220]);
  });

  it("is a share of the height of a low one", () => {
    expect(ends(400, 900)).toEqual([120, 120]);
  });
});

describe("where the canvas stands in the page", () => {
  const laptop = { canvas: 1044, page: 6000, window: 695 };

  it("is moved in steps, each a whole number of the small picture's points and of the screen's pixels", () => {
    const texel = texelOf(1.25, false);
    for (let above = 0; above < 3000; above += 37) {
      const at = placed(above, laptop, texel);
      expect(at % (texel * 4)).toBe(0);
    }
  });

  it("holds the window, with a margin over it and under it", () => {
    for (let above = 0; above < 5000; above += 61) {
      const at = placed(above, laptop, 3);
      expect(at).toBeLessThanOrEqual(above);
      expect(at + laptop.canvas).toBeGreaterThanOrEqual(above + laptop.window);
    }
  });

  it("stands at the page's top at its top, and does not go past its foot by more than a step", () => {
    expect(placed(0, laptop, 3)).toBe(0);
    expect(placed(1e6, laptop, 3) + laptop.canvas).toBeGreaterThanOrEqual(laptop.page);
    expect(placed(1e6, laptop, 3) + laptop.canvas).toBeLessThan(laptop.page + 12);
  });

  it("stays at the top of a page no taller than itself", () => {
    expect(placed(0, { canvas: 700, page: 700, window: 695 }, 4)).toBe(0);
  });

  it("gives the small picture a whole number of px to a point", () => {
    expect(texelOf(1.25, false)).toBe(3);
    expect(texelOf(3, true)).toBe(3);
    expect(texelOf(1, false)).toBe(4);
    expect(texelOf(3, true, 1.5)).toBe(4);
  });
});

describe("the wake a pointer leaves", () => {
  const FRAME = 1 / 60;
  /** How far the liquid gives way, in px. */
  const given = ([, , x, y]: number[]) => Math.hypot(x, y);
  /** Runs it on for a while, with what happens at each frame, and keeps how far it gave way. */
  const run = (wake: ReturnType<typeof waking>, from: number, seconds: number, each: (now: number) => void = () => {}) => {
    const seen: number[] = [];
    for (let now = from; now < from + seconds; now += FRAME) {
      each(now);
      seen.push(given(wake.step(now, FRAME)));
    }
    return seen;
  };
  const sweep = (wake: ReturnType<typeof waking>, speed: number) => (now: number) => wake.go(100 + speed * now, 300, now);

  it("grows and dies over time: nothing of it begins or ends at once", () => {
    const wake = waking();
    const moving = run(wake, 0, 1.5, sweep(wake, 400));
    const after = run(wake, 1.5, 4);
    const all = [...moving, ...after];
    expect(Math.max(...moving)).toBeGreaterThan(6);
    expect(all.at(-1)).toBeLessThan(0.3);
    expect(all[0]).toBeLessThan(0.5);
    for (let i = 1; i < all.length; i++) expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(1.6);
  });

  it("shifts the liquid by no more than 20 px, however fast the pointer goes", () => {
    const wake = waking();
    const moving = run(wake, 0, 2, sweep(wake, 20000));
    expect(Math.max(...moving)).toBeLessThanOrEqual(20);
  });

  it("is none where a finger scrolls: put down, moved, and taken by the scroll", () => {
    const wake = waking();
    wake.put(100, 500, 0);
    const seen = run(wake, 0, 0.15, (now) => wake.carry(100, 500 - 600 * now));
    wake.lift();
    expect(Math.max(...seen, ...run(wake, 0.15, 1))).toBe(0);
  });

  it("is one where a finger is held, and then carried", () => {
    const wake = waking();
    wake.put(100, 500, 0);
    run(wake, 0, 0.5);
    const seen = run(wake, 0.5, 1, (now) => wake.carry(100 + 300 * (now - 0.5), 500));
    expect(Math.max(...seen)).toBeGreaterThan(4);
  });
});
