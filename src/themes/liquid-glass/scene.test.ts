// What the scene works out without a graphics card: how tall its canvas is.
import { describe, expect, it } from "vitest";
import { steady } from "./scene.js";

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
