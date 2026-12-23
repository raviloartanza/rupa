import { describe, expect, it } from "vitest";
import type { Step } from "../src/engine/types.ts";
import { framesOf, shares, type Act } from "./tour.mts";

const tour: Step[] = [
  { at: 0.5, move: [0.7, 0.4], over: 1 },
  { at: 2, press: "[data-tour=a]" },
  { at: 3, move: [0.2, 0.9], over: 0.5, held: true },
  { at: 4, scroll: "#tables", over: 2 },
  { at: 7, move: [-0.1, 0.5] },
  { at: 8, end: true },
];

const at = (frames: Act[][], fps: number, seconds: number) => frames[Math.round(seconds * fps)];

describe("the frames of a tour", () => {
  const frames = framesOf(tour, 10, false);

  it("has one for every moment of its length, and the one that must equal the first", () => {
    expect(frames).toHaveLength(81);
    expect(frames[0]).toEqual([]);
    expect(frames[80]).toEqual([]);
  });

  it("carries the pointer there over the time given, starting from where it is", () => {
    expect(at(frames, 10, 0.4)).toEqual([]);
    expect(at(frames, 10, 0.5)).toEqual([{ kind: "move", to: [0.7, 0.4], progress: 0, start: true }]);
    expect(at(frames, 10, 1)).toEqual([{ kind: "move", to: [0.7, 0.4], progress: 0.5, start: false }]);
    expect(at(frames, 10, 1.5)).toEqual([{ kind: "move", to: [0.7, 0.4], progress: 1, start: false }]);
    expect(at(frames, 10, 1.6)).toEqual([]);
    expect(at(frames, 10, 7)).toEqual([{ kind: "move", to: [-0.1, 0.5], progress: 1, start: true }]);
  });

  it("presses and lets go again a moment later", () => {
    expect(at(frames, 10, 2)).toEqual([{ kind: "press", selector: "[data-tour=a]" }]);
    expect(at(frames, 10, 2.1)).toEqual([]);
    expect(at(frames, 10, 2.2)).toEqual([{ kind: "release" }]);
  });

  it("holds the button down through a drag", () => {
    expect(at(frames, 10, 3).map((act) => act.kind)).toEqual(["down", "move"]);
    expect(at(frames, 10, 3.5).map((act) => act.kind)).toEqual(["move", "up"]);
  });

  it("scrolls over the time given", () => {
    expect(at(frames, 10, 4)).toEqual([{ kind: "scroll", to: "#tables", progress: 0, start: true }]);
    expect(at(frames, 10, 5)).toEqual([{ kind: "scroll", to: "#tables", progress: 0.5, start: false }]);
    expect(at(frames, 10, 6)).toEqual([{ kind: "scroll", to: "#tables", progress: 1, start: false }]);
  });

  it("leaves a finger's screen without a pointer that only hovers", () => {
    const touch = framesOf(tour, 10, true);
    expect(at(touch, 10, 0.5)).toEqual([]);
    expect(at(touch, 10, 7)).toEqual([]);
    expect(at(touch, 10, 3).map((act) => act.kind)).toEqual(["down", "move"]);
    expect(at(touch, 10, 2)).toEqual([{ kind: "press", selector: "[data-tour=a]" }]);
  });

  it("refuses a tour that does not end", () => {
    expect(() => framesOf([{ at: 1, press: "a" }], 10, false)).toThrow(/end/);
  });
});

describe("the shares of a recording", () => {
  it("are runs one after another, all of the frames between them", () => {
    expect(shares(10, 3)).toEqual([
      [0, 4],
      [4, 7],
      [7, 10],
    ]);
    expect(shares(2, 3)).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });
});
