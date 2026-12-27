import { afterEach, describe, expect, it, vi } from "vitest";
import { holding } from "./holding";

afterEach(() => vi.unstubAllGlobals());

describe("what is read, held where it is as what stands above it changes", () => {
  /** A page scrolled so far, with one thing to read so far below the top of its window. */
  function page(scrollY: number, top: number) {
    const box = { top, height: 20 };
    const read = { getBoundingClientRect: () => ({ ...box, bottom: box.top + box.height }), children: [] };
    const scroll = { scrollTo: vi.fn(), scrollBy: vi.fn() };
    vi.stubGlobal("window", { scrollY, ...scroll });
    vi.stubGlobal("document", { body: { children: [read] }, documentElement: { style: { overflowAnchor: "" } } });
    vi.stubGlobal("getComputedStyle", () => ({ position: "static" }));
    return { box, ...scroll };
  }

  // Safari on iOS takes a step by so much twice in a theme's frame (docs/ARCHITECTURE.md).
  it("is gone back to by one place, not by a step from here", () => {
    const { box, scrollTo, scrollBy } = page(500, 100);
    holding(() => (box.top = 140));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 540, behavior: "instant" });
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("is left alone at the top of the page", () => {
    const { box, scrollTo } = page(0, 100);
    holding(() => (box.top = 140));
    expect(scrollTo).not.toHaveBeenCalled();
    expect(box.top).toBe(140);
  });
});
