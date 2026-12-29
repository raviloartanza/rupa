// The floor of the dark, both ways (DESIGN.md, Into the theme): the dark stands whole for at
// least 200 ms before it begins to lift, however fast the theme or the gallery is there.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasHandle } from "../canvas/types";
import type { Carrier } from "./carrier";
import { createWay } from "./way";

/** When the dark was whole, and when it began to lift. */
const seen = { whole: 0, lift: 0 };

// A dark that is there at once and a name that never comes: nothing but the floor holds the way.
vi.mock("./veil", () => ({
  createVeil: () => ({
    colour() {},
    close: async () => {
      seen.whole = performance.now();
      return true;
    },
    open: async () => {
      seen.lift = performance.now();
      return true;
    },
    wait() {},
    seen: async () => {},
    hush() {},
    cut() {},
  }),
}));

/** A frame that says it is whole as soon as it is listened to. */
const carrier = {
  slug: null,
  title: "Theme",
  frame: null,
  load() {},
  under() {},
  tell() {},
  stand() {},
  drop() {},
  listen(hear: (message: { type: "rupa:ready" }) => void) {
    queueMicrotask(() => hear({ type: "rupa:ready" }));
    return () => {};
  },
} as unknown as Carrier;
const canvas = { enter: async () => {}, back: async () => {}, sleep() {}, wake() {}, rest() {} } as unknown as CanvasHandle;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  vi.stubGlobal("requestAnimationFrame", (done: (time: number) => void) => setTimeout(() => done(performance.now()), 16));
  seen.whole = seen.lift = NaN;
  vi.stubGlobal("window", { setTimeout, clearTimeout, matchMedia: () => ({ matches: false }), location: { hostname: "rupa.example", search: "" } });
  vi.stubGlobal("document", { activeElement: null, body: null });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the dark between the gallery and a theme", () => {
  it("stands whole for 200 ms on the way in, though the theme is there at once", async () => {
    const way = createWay({ carrier: () => carrier, held: () => null, canvas: () => canvas });
    const route = way.enter({ slug: "one", source: "/frame/one", title: "One", dark: "black" });
    void route.then((go) => go && way.visit("one"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen.lift - seen.whole).toBeGreaterThanOrEqual(200);
    expect(seen.lift - seen.whole).toBeLessThan(260);
  });

  it("stands whole for 200 ms on the way back, though the gallery is there at once", async () => {
    const held = { ...carrier, slug: "one" } as unknown as Carrier;
    const way = createWay({ carrier: () => held, held: () => held, canvas: () => canvas });
    void way.back();
    const arrived = way.home();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await arrived).toBe(true);
    expect(seen.lift - seen.whole).toBeGreaterThanOrEqual(200);
    expect(seen.lift - seen.whole).toBeLessThan(260);
  });
});
