import { describe, expect, it } from "vitest";
import { framesTaken, measuring, meter, tracing } from "./meter";

/** As much of a page as the meter touches. */
function page() {
  const shown: { textContent: string; remove(): void; setAttribute(): void; style: { cssText: string } }[] = [];
  const createElement = () => {
    const element = { textContent: "", style: { cssText: "" }, setAttribute() {}, remove: () => void shown.splice(shown.indexOf(element), 1) };
    return element;
  };
  return { shown, document: { createElement, body: { append: (element: (typeof shown)[number]) => void shown.push(element) } } as unknown as Document };
}

describe("the meter of a staging build", () => {
  it("shows the frames a second and the quality step on a staging address", () => {
    const { shown, document } = page();
    const readout = meter("staging-rupa.example.com", document);
    readout?.show(58.6, 2);
    expect(shown.map((element) => element.textContent)).toEqual(["59 fps, step 2"]);
    readout?.hide(true);
    expect(shown).toEqual([]);
    readout?.hide(false);
    expect(shown).toHaveLength(1);
    readout?.remove();
    expect(shown).toEqual([]);
  });

  it("is not there on any other address", () => {
    const { shown, document } = page();
    for (const host of ["rupa.example.com", "localhost", "127.0.0.1", "mystaging-rupa.example.com", "rupa-staging.example.com"]) expect(meter(host, document), host).toBeUndefined();
    expect(shown).toEqual([]);
  });
});

describe("the measuring page of a frame", () => {
  it("is asked for by ?measure on a staging address", () => {
    for (const search of ["?measure", "?palette=night&measure", "?measure="]) expect(measuring("staging-rupa.example.com", search), search).toBe(true);
  });

  it("is not there without the parameter, or on any other address", () => {
    for (const search of ["", "?palette=night", "?measured", "?own=measure"]) expect(measuring("staging-rupa.example.com", search), search).toBe(false);
    for (const host of ["rupa.example.com", "localhost", "127.0.0.1", "mystaging-rupa.example.com"]) expect(measuring(host, "?measure"), host).toBe(false);
  });
});

describe("the trace of a staging build", () => {
  it("is asked for by ?trace on a staging address alone", () => {
    for (const search of ["?trace", "?palette=night&trace"]) expect(tracing("staging-rupa.example.com", search), search).toBe(true);
    for (const search of ["", "?traced", "?measure", "?own=trace"]) expect(tracing("staging-rupa.example.com", search), search).toBe(false);
    for (const host of ["rupa.example.com", "localhost", "127.0.0.1", "mystaging-rupa.example.com"]) expect(tracing(host, "?trace"), host).toBe(false);
  });
});

describe("the trace of a way between pages", () => {
  it("says how long it took, in how many frames, and its longest", () => {
    expect(framesTaken([1000, 1016, 1032, 1082, 1098])).toBe("98 ms in 4 frames, the longest 50 ms");
    expect(framesTaken([1000])).toBe("0 ms in 0 frames, the longest 0 ms");
  });
});
