import { describe, expect, it } from "vitest";
import { asText, detail, type GalleryReport, type Measured } from "./gallery-report";

const row: Measured = {
  name: "At rest, as shipped (drifting)",
  canvas: "856x1852",
  rate: 55.4,
  frame: { median: 16.9, worst: 33.8 },
  late: { late: 9, missed: 9, longest: 34.2, apart: { median: 12, min: 2, max: 30 }, bunched: 4, marked: 8, share: 0.508 },
  seconds: 2,
  drawn: 55.4,
  calls: 7,
  work: { median: 2.14, worst: 4.02 },
  uploads: 30,
  upload: { median: 1.2, worst: 3.04 },
  video: { shown: 29.5, dropped: 0.5 },
  loaded: 0,
};

const report: GalleryReport = {
  title: "2026-12-24 10:30 UTC",
  once: ["Canvas: 856x1852 device pixels, pixel ratio 2"],
  device: [["Graphics card, as WebGL names it", "Apple GPU"]],
  visit: ["First picture: 1.4 s after opening the page"],
  rows: [row, { name: "Videos stopped", failed: "no video plays" }, { ...row, name: "Without the mist", gpu: { median: 4.1, worst: 6 }, note: "the ground shows where the mist was" }],
  notes: ["Frames stop at the screen's rate."],
};

describe("what a row of the gallery's run says", () => {
  it("tells the late frames: how many, how they were spread, and whether they followed a video's picture", () => {
    const text = detail(row).join(" · ");
    expect(text).toContain("late 4.5 a second (9 screen frames missed), longest 34 ms");
    expect(text).toContain("every 12 frames in the middle (2 to 30), 4 of 9 in bunches");
    expect(text).toContain("8 of 9 after a new video picture (51% of frames had one)");
    expect(text).toContain("processor 2.1 / 4.0 ms");
    expect(text).toContain("uploads 30 a second, 1.2 / 3.0 ms");
    expect(text).toContain("video 30 shown, 0.5 dropped a second");
    expect(text).not.toContain("card");
  });

  it("keeps a rate under one from reading as none, and tells of videos loaded anew", () => {
    const text = detail({ ...row, drawn: 0.6, uploads: 0.6, loaded: 2 }).join(" · ");
    expect(text).toContain("drawn 0.6/s");
    expect(text).toContain("uploads 0.6 a second");
    expect(text).toContain("videos loaded anew: 2");
  });

  it("says that none came late, and leaves out what there was none of", () => {
    const quiet = { ...row, late: { late: 0, missed: 0, longest: 17, apart: undefined, bunched: 0, marked: 0, share: 0 }, work: undefined, upload: undefined, uploads: 0, video: { shown: 0, dropped: 0 }, calls: undefined };
    const text = detail(quiet).join(" · ");
    expect(text).toContain("none late");
    expect(text).not.toMatch(/processor|calls|undefined|NaN/);
  });
});

describe("the text that is copied from the gallery's run", () => {
  it("holds what was found once, what a visitor got, and a line for each row", () => {
    const text = asText(report);
    expect(text).toContain("Rupa gallery measure: 2026-12-24 10:30 UTC");
    expect(text).toContain("Graphics card, as WebGL names it: Apple GPU");
    expect(text).toContain("Canvas: 856x1852 device pixels, pixel ratio 2");
    expect(text).toContain("First picture: 1.4 s");
    expect(text).toContain("At rest, as shipped (drifting) | 55 | 16.9 / 33.8 | late 4.5 a second");
    expect(text).toContain("Videos stopped | not measured: no video plays");
    expect(text).toContain("card 4.1 / 6.0 ms");
    expect(text).toContain("the ground shows where the mist was");
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });
});
