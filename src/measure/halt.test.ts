import { afterEach, describe, expect, it, vi } from "vitest";
import { watchSurroundings } from "./halt";

/** A window and a document as a run watches them. `reach` is as far down as the page can go, `from`
    where it stands; `late` tells of a position asked for only after the script that asked. */
function page({ touch = false, reach = Infinity, from = 0, late = false } = {}) {
  const asked: number[] = [];
  const window = Object.assign(new EventTarget(), {
    scrollY: from,
    devicePixelRatio: 3,
    matchMedia: (query: string) => ({ matches: touch && query === "(pointer: coarse)" }),
    scrollTo({ top }: { top: number }) {
      asked.push(top);
      const stand = () => void (window.scrollY = Math.min(top, reach));
      if (late) setTimeout(stand, 0);
      else stand();
    },
    /** What a browser that scrolls in another process does: an old position, told of late. */
    reports(top: number) {
      window.scrollY = top;
      window.dispatchEvent(new Event("scroll"));
    },
  });
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);
  vi.stubGlobal("requestAnimationFrame", (done: (now: number) => void) => setTimeout(() => done(performance.now()), 0));
  const element = { clientWidth: 428, clientHeight: 800 };
  const halt = new AbortController();
  const watcher = watchSurroundings(element as HTMLElement, halt);
  return { window, document, element, halt, watcher, asked };
}

describe("what halts a run", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("is not a position that comes back late and stale: it is put right", () => {
    const { window, halt, watcher } = page();
    watcher.scroll(800);
    window.reports(0);
    expect(halt.signal.aborted).toBe(false);
    expect(window.scrollY).toBe(800);
  });

  it("is still a hidden tab, another zoom, or another width", () => {
    for (const change of [
      (at: ReturnType<typeof page>) => (at.document.visibilityState = "hidden"),
      (at: ReturnType<typeof page>) => (at.window.devicePixelRatio = 2),
      (at: ReturnType<typeof page>) => (at.element.clientWidth = 390),
    ]) {
      const at = page({ touch: true });
      change(at);
      at.window.dispatchEvent(new Event("resize"));
      expect(at.halt.signal.aborted).toBe(true);
    }
  });

  it("is not the browser's bar, which takes height from a phone and gives it back", () => {
    const { window, element, halt } = page({ touch: true });
    element.clientHeight = 890;
    window.dispatchEvent(new Event("resize"));
    expect(halt.signal.aborted).toBe(false);
  });

  it("is another height where no bar comes and goes: a window pulled smaller", () => {
    const { window, element, halt } = page();
    element.clientHeight = 500;
    window.dispatchEvent(new Event("resize"));
    expect(halt.signal.reason).toBe("The window changed its size.");
  });
});

describe("how far the page stood from where it was asked to be", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("is the worst of what was seen", () => {
    const { window, watcher } = page();
    watcher.scroll(800);
    expect(watcher.strayed()).toBe(0);
    window.reports(300);
    window.reports(790);
    expect(watcher.strayed()).toBe(500);
  });

  it("does not count the way of the run's own jump, told of late by a browser that scrolls in another process", async () => {
    const { watcher } = page({ from: 7029, late: true });
    await expect(watcher.stand(0)).resolves.toBe(true);
    expect(watcher.strayed()).toBe(0);
  });

  it("tells whether a wait for a place ended there", async () => {
    const there = page();
    await expect(there.watcher.stand(800)).resolves.toBe(true);
    const short = page({ reach: 600 });
    await expect(short.watcher.stand(800)).resolves.toBe(false);
    expect(short.watcher.where()).toBe(600);
  });
});
