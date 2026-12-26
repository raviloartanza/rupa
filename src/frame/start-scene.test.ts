// The code that starts a scene and looks after it: a frame runs it, and every prompt with a
// scene carries it, so what holds here holds in a user's project too.
import { afterEach, describe, expect, it, vi } from "vitest";
import { startScene } from "./start-scene.js";

/** A device and its page, with a screen whose frames the test counts out by hand. */
function device({ renderer = "A graphics card", saveData = false, forced = false, webgl = true, calm = false } = {}) {
  const asked = new Map<number, (time: number) => void>();
  const listeners: (() => void)[] = [];
  let next = 0;
  let now = 0;
  let see: (entries: { isIntersecting: boolean }[]) => void = () => {};
  const page = { hidden: false, readyState: "complete", documentElement: {}, addEventListener: (_: string, run: () => void) => listeners.push(run) };
  const info = { UNMASKED_RENDERER_WEBGL: 1 };
  const context = { getExtension: (name: string) => (name === "WEBGL_debug_renderer_info" ? info : null), getParameter: () => renderer };

  vi.stubGlobal("document", { ...page, createElement: () => ({ getContext: () => (webgl ? context : null) }) });
  vi.stubGlobal("navigator", { connection: { saveData } });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("forced") ? forced : calm }));
  vi.stubGlobal("requestIdleCallback", (run: () => void) => run());
  vi.stubGlobal("requestAnimationFrame", (run: (time: number) => void) => (asked.set(++next, run), next));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => asked.delete(id));
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => ` value of ${name} ` }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(run: typeof see) {
        see = run;
      }
      observe() {}
      disconnect() {}
    },
  );

  const settled = () => new Promise<void>((done) => setImmediate(done));
  return {
    /** So many milliseconds of a screen that shows a frame every `frame` of them. */
    async pass(milliseconds: number, frame = 1000 / 60) {
      for (let spent = 0; spent < milliseconds; spent += frame) {
        await settled();
        now += frame;
        const due = [...asked.values()];
        asked.clear();
        for (const run of due) run(now);
      }
      await settled();
    },
    /** Whether anything is waiting for the next frame. */
    watching: () => asked.size > 0,
    scroll: (inView: boolean) => see([{ isIntersecting: inView }]),
    hide(hidden: boolean) {
      (document as unknown as { hidden: boolean }).hidden = hidden;
      for (const run of listeners) run();
    },
  };
}

function sceneModule() {
  const taken: number[] = [];
  const step = (n: number) => ({ take: () => taken.push(n), undo: () => taken.push(-n) });
  const scene = { start: vi.fn(), stop: vi.fn(), update: vi.fn(), seek: vi.fn(), dispose: vi.fn(), steps: [step(1), step(2)] };
  const mount = vi.fn(async () => scene);
  return { taken, scene, mount, load: vi.fn(async () => ({ mount, tokenNames: ["color-ink", "fixture-glow"] })) };
}

const marked = new Set<string>();
const container = { toggleAttribute: (name: string, on: boolean) => void (on ? marked.add(name) : marked.delete(name)) } as unknown as HTMLElement;
const stilled = () => marked.has("data-stilled");

afterEach(() => {
  vi.unstubAllGlobals();
  marked.clear();
});

describe("starting a scene", () => {
  it.each([
    ["on a renderer that draws in software", { renderer: "Google SwiftShader" }],
    ["on llvmpipe", { renderer: "llvmpipe (LLVM 15.0.7, 256 bits)" }],
    ["without WebGL", { webgl: false }],
    ["on a device that saves data", { saveData: true }],
    ["under forced colours", { forced: true }],
  ])("does not so much as fetch it %s", async (_, options) => {
    const screen = device(options);
    const { load } = sceneModule();
    const view = startScene(container, load, { files: "/files/" });
    await screen.pass(500);
    expect(await view.ready).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
    // No scene will come, so the still is what is shown.
    expect(stilled()).toBe(true);
  });

  it("leaves the still hidden where a scene is on its way, and shows it where the scene fails", async () => {
    const screen = device();
    const { load } = sceneModule();
    const view = startScene(container, load, { files: "/files/" });
    expect(stilled()).toBe(false);
    await screen.pass(500);
    await view.ready;
    expect(stilled()).toBe(false);

    vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = startScene(container, () => Promise.reject(new Error("no file")), { files: "/files/" });
    await failed.ready;
    expect(stilled()).toBe(true);
  });

  it("gives mount the tokens the scene names, from the custom properties, and the folder of its files", async () => {
    const screen = device();
    const { load, mount, scene } = sceneModule();
    const view = startScene(container, load, { files: "/files/fixture" });
    await screen.pass(500);
    expect(mount).toHaveBeenCalledWith(container, { "color-ink": "value of --color-ink", "fixture-glow": "value of --fixture-glow" }, { files: "/files/fixture" });
    expect(await view.ready).toBe(scene);
    expect(scene.start).toHaveBeenCalled();
  });

  // Taking the look again costs a scene what making it cost: its colours, its lights, what it mirrors.
  it("gives the new scene its tokens again only if the look changed while it was on its way", async () => {
    const screen = device();
    const { load, scene } = sceneModule();
    startScene(container, load, { files: "/files/" });
    await screen.pass(500);
    expect(scene.update).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
    const other = device();
    const again = sceneModule();
    again.mount.mockImplementation(async () => {
      vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => `another ${name}` }));
      return again.scene;
    });
    startScene(container, again.load, { files: "/files/" });
    await other.pass(500);
    expect(again.scene.update).toHaveBeenCalledWith({ "color-ink": "another --color-ink", "fixture-glow": "another --fixture-glow" });
  });

  it("takes the scene's next step when it stays under 45 frames a second, and gives it back when it runs steadily", async () => {
    const screen = device();
    const { load, taken } = sceneModule();
    startScene(container, load, { files: "/files/" });
    await screen.pass(500);
    // The seconds a scene starts in are not judged.
    await screen.pass(1900, 1000 / 30);
    expect(taken).toEqual([]);
    await screen.pass(2300, 1000 / 30);
    expect(taken).toEqual([1]);
    await screen.pass(4300, 1000 / 30);
    expect(taken).toEqual([1, 2]);
    await screen.pass(13_000);
    expect(taken).toEqual([1, 2, -2]);
  });

  // A phone that saves its battery shows 30 frames a second however fast it draws.
  it("takes none on a screen held to 30 frames a second", async () => {
    const screen = device();
    const { load, taken } = sceneModule();
    startScene(container, load, { files: "/files/" });
    await screen.pass(1000, 1000 / 30);
    await screen.pass(4000, 1000 / 30);
    expect(taken).toEqual([]);
  });

  it("rests it out of view, on a hidden page, and when asked, and counts no frames then", async () => {
    const screen = device();
    const { load, scene } = sceneModule();
    const view = startScene(container, load, { files: "/files/" });
    await screen.pass(500);

    for (const [rest, wake] of [
      [() => screen.scroll(false), () => screen.scroll(true)],
      [() => screen.hide(true), () => screen.hide(false)],
      [() => view.rest(true), () => view.rest(false)],
    ]) {
      scene.start.mockClear();
      scene.stop.mockClear();
      rest();
      expect(scene.stop).toHaveBeenCalled();
      expect(screen.watching()).toBe(false);
      wake();
      expect(scene.start).toHaveBeenCalled();
    }

    view.update();
    expect(scene.update).toHaveBeenCalledWith(expect.objectContaining({ "color-ink": "value of --color-ink" }));
    view.dispose();
    expect(scene.dispose).toHaveBeenCalled();
    expect(screen.watching()).toBe(false);
  });

  it("disposes of a scene that arrives after the view has gone", async () => {
    const screen = device();
    const { load, scene } = sceneModule();
    const view = startScene(container, load, { files: "/files/" });
    view.dispose();
    await screen.pass(500);
    expect(scene.start).not.toHaveBeenCalled();
    expect(await view.ready).toBeUndefined();
  });

  it("counts no frames for a visitor who asks for less motion", async () => {
    const screen = device({ calm: true });
    const { load, scene } = sceneModule();
    startScene(container, load, { files: "/files/" });
    await screen.pass(500);
    expect(scene.start).toHaveBeenCalled();
    expect(screen.watching()).toBe(false);
  });
});
