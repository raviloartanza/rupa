import { describe, expect, it } from "vitest";
import { comingScript } from "./coming";

/** Runs the head script against a browser that is this much of one. */
function run({
  path = "/",
  stored = {} as Record<string, string>,
  reduced = false,
  forced = false,
  savesData = false,
  renderer = "ANGLE (NVIDIA GeForce)" as string | null,
  trusted = false,
  refused = false,
  search = "",
}) {
  const root = { dataset: {} as Record<string, string> };
  const window_ = { __rupaGraphicsCard: trusted };
  const names = ["location", "localStorage", "matchMedia", "navigator", "document", "window"];
  const values = [
    { pathname: path, search },
    {
      getItem: (key: string) => {
        if (refused) throw new Error("refused");
        return stored[key] ?? null;
      },
    },
    (query: string) => ({ matches: query.includes("reduced-motion") ? reduced : query.includes("forced-colors") ? forced : false }),
    { connection: { saveData: savesData } },
    {
      documentElement: root,
      createElement: () => ({
        getContext: () =>
          renderer === null
            ? null
            : { RENDERER: 1, getParameter: () => renderer, getExtension: (name: string) => (name === "WEBGL_lose_context" ? { loseContext() {} } : null) },
      }),
    },
    window_,
  ];
  new Function(...names, comingScript)(...values);
  return root.dataset;
}

// It runs in the head, so that the served grid is not seen where the canvas takes over.
describe("the script that says a canvas is coming", () => {
  it("says so on the gallery of a device that draws, and that it is a first visit", () => {
    expect(run({})).toEqual({ canvas: "coming", first: "" });
    expect(run({ stored: { "rupa.seen": "1" } })).toEqual({ canvas: "coming" });
    expect(run({ renderer: "SwiftShader", trusted: true })).toEqual({ canvas: "coming", first: "" });
  });

  it.each([
    ["on another page", { path: "/themes/a" }],
    ["under forced colours", { forced: true }],
    ["where data is saved", { savesData: true }],
    ["without WebGL", { renderer: null }],
    ["where WebGL is drawn in software", { renderer: "ANGLE (Google, SwiftShader Device)" }],
  ])("says nothing %s", (_, device) => {
    expect(run(device).canvas).toBeUndefined();
  });

  // There is no switch between the canvas and the flat page: what a visitor chose once is
  // not asked, and under reduced motion the canvas opens, calm (PRD, FR-03).
  it("says so under reduced motion, and whatever was once chosen", () => {
    expect(run({ reduced: true }).canvas).toBe("coming");
    expect(run({ stored: { "rupa.arrangement": "grid", "rupa.seen": "1" } }).canvas).toBe("coming");
  });

  it("says that the address asks for some themes, whatever draws the gallery", () => {
    for (const search of ["?q=quire", "?kind=finance", "?a=1&mood=calm", "?tone=dark"]) expect(run({ search, renderer: null }).asked).toBe("");
    for (const search of ["", "?q=", "?measure", "?equal=1"]) expect(run({ search }).asked).toBeUndefined();
    expect(run({ search: "?q=quire", path: "/themes/a" }).asked).toBeUndefined();
  });

  it("does nothing, rather than fail, where storage is refused", () => {
    expect(() => run({ refused: true })).not.toThrow();
  });
});
