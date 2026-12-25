import { describe, expect, it } from "vitest";
import { asText, cells, journeyLines, visitLines, type Report, type Row, type Visit } from "./report";

const row: Row = { name: "As shipped, step 0", canvas: "1920x1080", rate: 41.6, frame: { median: 23.94, worst: 31.02 }, gpu: { median: 21.4, worst: 27.9 }, calls: 112 };

describe("one slow scroll", () => {
  it("tells how many frames came late, between which stations, and where the latest were", () => {
    const steps = [
      { ms: 16.7, station: 0, back: false },
      { ms: 50, station: 0.9, back: false },
      { ms: 33, station: 2, back: false },
      { ms: 16.7, station: 1.5, back: true },
      { ms: 40, station: 0.4, back: true },
    ];
    const [all, between, worst] = journeyLines(steps, 16.7, 3);
    expect(all).toContain("3 of 5 frames came late, the longest 50 ms");
    expect(between).toContain("0 to 1: 2, 1 to 2: 1");
    expect(worst).toContain("50 ms at station 0.9 on the way out, 40 ms at station 0.4 on the way back, 33 ms at station 2.0 on the way out");
    expect(journeyLines([steps[0]], 16.7, 3)[2]).toContain("none");
  });
});

describe("a row of the table", () => {
  it("rounds to what can be told apart", () => {
    expect(cells(row)).toEqual({ rate: "42", frame: "23.9 / 31.0", gpu: "21.4 / 27.9" });
  });

  it("gives the time of one drawing where the graphics card cannot be timed", () => {
    expect(cells({ ...row, gpu: undefined, drawing: { ms: 5.2, under: false } }).gpu).toBe("5.2 by 4 drawings");
    expect(cells({ ...row, gpu: undefined, drawing: { ms: 4.17, under: true } }).gpu).toBe("under 4.2 by 4 drawings");
    expect(cells({ ...row, gpu: undefined }).gpu).toBe("-");
  });

  it("has no figures for a row that could not be measured", () => {
    expect(cells({ name: "x", canvas: "", failed: "device lost" })).toEqual({ rate: "-", frame: "-", gpu: "-" });
  });
});

const visit: Visit = {
  first: 2412,
  arrived: 1980,
  built: 1100,
  steps: [{ step: 1, at: 2100, rate: 31.4 }, { step: 1, at: 16_000, rate: 60, back: true }],
  rates: [{ rate: 31.4, step: 0 }, { rate: 58.2, step: 1 }],
  frames: [
    { at: 100, ms: 412 },
    { at: 200, ms: 16 },
    { at: 9000, ms: 80 },
  ],
  watched: 10_000,
  blocks: [{ at: 1200, ms: 900 }],
};

describe("what a visitor gets", () => {
  it("tells when the first frame came, each step the judge took, and the longest frames", () => {
    const text = visitLines(visit).join("\n");
    expect(text).toContain("First frame: 2.4 s after opening the page, 2.0 s after the page began to arrive (the scene took 1.1 s to build)");
    expect(text).toContain("Step 1 taken 2.1 s after the first frame, at 31 frames a second");
    expect(text).toContain("Step 1 given back 16.0 s after the first frame, at 60 frames a second");
    expect(text).toContain("31 (step 0), 58 (step 1)");
    expect(text).toContain("412 ms at 0.1 s, 80 ms at 9.0 s, 16 ms at 0.2 s");
    expect(text).toContain("Frames over 50 ms: 2 of 3 in 10 s");
    expect(text).toContain("900 ms at 1.2 s");
  });

  it("names the stages of the start, where the scene tells them", () => {
    const text = visitLines({ ...visit, asked: 640, stages: [["ground picture", 212.4], ["waiting between slices", 31]] }).join("\n");
    expect(text).toContain("The scene was asked for 0.6 s after the page began to arrive");
    expect(text).toContain("Its start: ground picture 212 ms, waiting between slices 31 ms");
    expect(visitLines(visit).join("\n")).not.toContain("Its start");
  });

  it("says that no step was taken, and leaves out what the browser does not tell", () => {
    const text = visitLines({ ...visit, steps: [], blocks: undefined }).join("\n");
    expect(text).toContain("No step was taken");
    expect(text).not.toContain("main thread");
  });

  it("says why nothing was watched", () => {
    expect(visitLines({ none: "Data saver is on: the page shows the still." })).toEqual(["Data saver is on: the page shows the still."]);
  });
});

describe("the text that is copied", () => {
  const report: Report = {
    title: "object-stage, 2026-12-24 10:30 UTC",
    device: [
      ["Graphics card", "Intel UHD"],
      ["Drawn with", "WebGPU"],
    ],
    visit: ["No step was taken."],
    rows: [row, { name: "Without bloom", canvas: "1920x1080", failed: "device lost" }, { ...row, name: "The scene alone", standIn: true, note: "drawn with errors: trust no figure here" }],
    notes: ["Frame times stop at the screen's rate."],
  };

  it("carries the device, the visit, every row, and the notes, as plain lines", () => {
    const text = asText(report);
    expect(text.split("\n")[0]).toBe("Rupa scene measure: object-stage, 2026-12-24 10:30 UTC");
    expect(text).toContain("Graphics card: Intel UHD\nDrawn with: WebGPU");
    expect(text).toContain("No step was taken.");
    expect(text).toContain("As shipped, step 0 | 1920x1080 | 42 | 23.9 / 31.0 | 21.4 / 27.9 | 112");
    expect(text).toContain("Without bloom | not measured: device lost");
    expect(text).toContain("The scene alone (stand-in) | 1920x1080 | 42 | 23.9 / 31.0 | 21.4 / 27.9 | 112 | drawn with errors: trust no figure here");
    expect(text).toContain("Frame times stop at the screen's rate.");
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });

  it("says why there are no rows, where none were measured", () => {
    const text = asText({ ...report, rows: [], unmeasured: "the scene is drawn in software." });
    expect(text).toContain("WHAT COSTS WHAT\nNot measured: the scene is drawn in software.");
    expect(text).not.toContain("Draw calls");
  });
});
