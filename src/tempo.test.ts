import { afterEach, describe, expect, it, vi } from "vitest";

/** The tempo as a page of this host and query reads it, with what its tab has kept. */
async function tempoOf(hostname: string, search: string, kept: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubGlobal("window", {
    location: { hostname, search },
    sessionStorage: { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, value: string) => void (kept[key] = value) },
  });
  // Read without the CSS it lays, which needs a document.
  const { TEMPO, tempoed, atTempo } = await import("./tempo");
  return { TEMPO, tempoed, atTempo, kept };
}

describe("the tempo the owner can try on staging", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is 1 unless an address asks for another", async () => {
    expect((await tempoOf("staging-rupa.piloo.site", "")).TEMPO).toBe(1);
  });

  it("is taken from the address, and held for the tab", async () => {
    const first = await tempoOf("staging-rupa.piloo.site", "?tempo=1.25");
    expect(first.TEMPO).toBe(1.25);
    expect((await tempoOf("staging-rupa.piloo.site", "?q=x", first.kept)).TEMPO).toBe(1.25);
    expect((await tempoOf("staging-rupa.piloo.site", "?tempo=1", first.kept)).TEMPO).toBe(1);
    expect((await tempoOf("staging-rupa.piloo.site", "", first.kept)).TEMPO).toBe(1);
  });

  it("ignores a value it does not know, in silence", async () => {
    expect((await tempoOf("staging-rupa.piloo.site", "?tempo=3")).TEMPO).toBe(1);
    expect((await tempoOf("staging-rupa.piloo.site", "?tempo=2", { "rupa.tempo": "1.5" })).TEMPO).toBe(1.5);
    expect((await tempoOf("staging-rupa.piloo.site", "", { "rupa.tempo": "9" })).TEMPO).toBe(1);
  });

  it("is nothing anywhere else", async () => {
    for (const host of ["rupa.piloo.site", "localhost", "rupa-staging.piloo.site"]) {
      expect((await tempoOf(host, "?tempo=1.5", { "rupa.tempo": "1.5" })).TEMPO, host).toBe(1);
    }
  });

  it("is 1 where storage is refused", async () => {
    vi.resetModules();
    vi.stubGlobal("window", {
      location: { hostname: "staging-rupa.piloo.site", search: "?tempo=1.5" },
      get sessionStorage(): never {
        throw new Error("refused");
      },
    });
    expect((await import("./tempo")).TEMPO).toBe(1);
  });

  it("stretches every time it is given", async () => {
    const { tempoed } = await tempoOf("staging-rupa.piloo.site", "?tempo=1.5");
    expect(tempoed({ small: 0.36, fly: 1.3 })).toEqual({ small: 0.36 * 1.5, fly: 1.3 * 1.5 });
  });

  it("stretches a theme's durations and nothing else of its look", async () => {
    const tokens = { "duration-quick": "360ms", "duration-move": "0.7s", "space-1": "8px" };
    expect((await tempoOf("staging-rupa.piloo.site", "?tempo=1.5")).atTempo(tokens)).toEqual({ "duration-quick": "540ms", "duration-move": "1.05s", "space-1": "8px", tempo: "1.5" });
    expect((await tempoOf("rupa.piloo.site", "?tempo=1.5")).atTempo(tokens)).toBe(tokens);
  });
});
