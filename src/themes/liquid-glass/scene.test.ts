// What the scene works out without a graphics card: how tall its canvas is, and how round a pane.
import { describe, expect, it } from "vitest";
import { corners, ends, steady } from "./scene.js";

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
