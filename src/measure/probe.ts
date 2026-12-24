// Reaches into a running scene from outside, to see what it is made of and to switch parts of
// its drawing off: three's own classes are patched while the page is measured. The scene's
// code is neither changed nor copied, so what is timed is what ships. Only the measuring page
// loads this.
import * as THREE from "three/webgpu";

/** What is changed about the drawing. `passSamples` and `screenSamples` hold for a scene built after. */
export type Switches = { off?: "dof" | "bloom"; direct?: boolean; passSamples?: number; screenSamples?: number };

// The parts of three that are patched, several of them private: `three` is pinned by the lock file.
type Methods = Record<string, (this: never, ...args: never[]) => unknown>;

export function reach() {
  const switches: Switches = {};
  const seen: { renderer?: THREE.WebGPURenderer; scene?: THREE.Scene; camera?: THREE.Camera; passes: boolean; samples: number; dof: boolean; bloom: boolean } = { passes: false, samples: 0, dof: false, bloom: false };
  const undo: (() => void)[] = [];

  /** Puts `make(original)` in the place of a method, and remembers how to take it back. */
  function patch<This, Args extends unknown[]>(prototype: object, name: string, make: (original: (this: This, ...args: Args) => unknown) => (this: This, ...args: Args) => unknown) {
    const methods = prototype as Methods;
    const own = Object.getOwnPropertyDescriptor(methods, name);
    methods[name] = make(methods[name] as unknown as (this: This, ...args: Args) => unknown) as unknown as Methods[string];
    undo.push(() => (own ? Object.defineProperty(methods, name, own) : delete methods[name]));
  }

  type Renderer = THREE.WebGPURenderer & { _samples: number };
  patch<Renderer, []>(THREE.WebGPURenderer.prototype, "init", (init) => function () {
    if (seen.renderer !== this) {
      seen.renderer = this;
      if (switches.screenSamples !== undefined) this._samples = switches.screenSamples;
      // The scene's own drawing goes through here, in its first pass or straight to the screen.
      const render = this.render;
      this.render = function (this: Renderer, scene, camera) {
        if ((scene as THREE.Scene).isScene) Object.assign(seen, { scene, camera });
        return render.call(this, scene, camera);
      };
    }
    return init.call(this);
  });

  // Every pass is asked to draw here, known by its type's name: importing the addons themselves
  // would change how the bundler splits the scene's own code. A pass left undrawn leaves its
  // last picture to be read, at the same cost as any other.
  const PASSES: Record<string, "bloom" | "dof"> = { BloomNode: "bloom", DepthOfFieldNode: "dof" };
  patch<unknown, [{ type?: string }]>(THREE.NodeFrame.prototype, "updateBeforeNode", (update) => function (node) {
    const pass = node.type ? PASSES[node.type] : undefined;
    if (pass) seen[pass] = true;
    if (!pass || switches.off !== pass) return update.call(this, node);
  });

  patch<unknown, []>(THREE.RenderPipeline.prototype, "render", (render) => function () {
    if (switches.direct && seen.scene && seen.camera) return seen.renderer!.render(seen.scene, seen.camera);
    return render.call(this);
  });

  patch<{ renderTarget: THREE.RenderTarget }, [unknown]>(THREE.PassNode.prototype, "_setupRenderTarget", (setUp) => function (renderer) {
    setUp.call(this, renderer);
    seen.passes = true;
    // As the pass asked for it, whatever is put in its place.
    seen.samples = Math.max(seen.samples, this.renderTarget.samples);
    if (switches.passSamples !== undefined) this.renderTarget.samples = switches.passSamples;
  });

  return { switches, seen, restore: () => undo.splice(0).reverse().forEach((each) => each()) };
}

type Shadow = { needsUpdate: boolean };

/** The shadow maps of a scene. */
export function shadowsOf(scene: THREE.Scene | undefined): Shadow[] {
  const shadows: Shadow[] = [];
  scene?.traverse((node) => {
    const light = node as THREE.SpotLight;
    if (light.isLight && light.castShadow && light.shadow) shadows.push(light.shadow);
  });
  return shadows;
}

/** Keeps the shadow maps from being redrawn, until the returned function is called. */
export function holdShadows(shadows: Shadow[]) {
  for (const shadow of shadows) Object.defineProperty(shadow, "needsUpdate", { configurable: true, enumerable: true, get: () => false, set: () => {} });
  return () => {
    for (const shadow of shadows) Object.defineProperty(shadow, "needsUpdate", { configurable: true, enumerable: true, writable: true, value: true });
  };
}

export type Device = { isWebGPU: boolean; timer?: THREE.GPUTimer; errors: () => number; lost: () => boolean; drain: () => Promise<unknown>; adapter?: { vendor?: string; architecture?: string; description?: string; isFallbackAdapter?: boolean } };

/** What draws for a renderer: the interface, the card, its timer, and the errors it reports. */
export function deviceOf(renderer: THREE.WebGPURenderer): Device {
  const backend = renderer.backend as unknown as {
    isWebGPUBackend?: boolean;
    hasTimestamp: boolean;
    device?: EventTarget & { adapterInfo?: Device["adapter"]; lost: Promise<unknown>; queue: { onSubmittedWorkDone: () => Promise<unknown> } };
    gl?: WebGL2RenderingContext;
  };
  let errors = 0;
  let lost = false;
  backend.device?.addEventListener("uncapturederror", () => errors++);
  // Whatever the reason given: a graphics process that stops says "destroyed", which three
  // takes for its own doing, and goes on drawing nothing at the screen's full rate.
  void backend.device?.lost.then(() => (lost = true));
  return {
    isWebGPU: !!backend.isWebGPUBackend,
    timer: backend.hasTimestamp ? new THREE.GPUTimer(renderer) : undefined,
    adapter: backend.device?.adapterInfo,
    // WebGL says it when asked; WebGPU tells as it happens.
    errors: () => errors + (backend.gl && backend.gl.getError() !== backend.gl.NO_ERROR ? 1 : 0),
    lost: () => lost || !!backend.gl?.isContextLost(),
    // WebGL has no such promise; its drawing waits for the frame by itself.
    // A lost device is told of by `lost`, not here.
    drain: async () => backend.device?.queue.onSubmittedWorkDone().catch(() => {}),
  };
}
