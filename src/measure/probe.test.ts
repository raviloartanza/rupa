import { NodeFrame, NodeUpdateType, PassNode, PerspectiveCamera, Scene } from "three/webgpu";
import { describe, expect, it } from "vitest";
import { deviceOf, reach } from "./probe";

/** As much of three's WebGPU renderer as `deviceOf` reads, on a device that is lost when told. */
function renderer() {
  let lose: (info: { reason: string }) => void = () => {};
  let finish: () => void = () => {};
  const queue = { onSubmittedWorkDone: () => new Promise<void>((done) => (finish = done)) };
  const device = { lost: new Promise((done) => (lose = done)), queue, addEventListener() {} };
  return { lose: () => lose({ reason: "destroyed" }), finish: () => finish(), renderer: { backend: { isWebGPUBackend: true, hasTimestamp: false, device } } as never };
}

describe("the device that draws", () => {
  // A graphics process that stops reports "destroyed", which three takes for its own doing
  // and goes on drawing nothing, at the screen's full rate.
  it("is known to be lost whatever reason the browser gives", async () => {
    const fake = renderer();
    const card = deviceOf(fake.renderer);
    expect(card.lost()).toBe(false);
    fake.lose();
    await Promise.resolve();
    expect(card.lost()).toBe(true);
  });

  // Work still queued would be timed as the next row's.
  it("is waited for until it has done all it was given", async () => {
    const fake = renderer();
    let done = false;
    const drained = deviceOf(fake.renderer).drain().then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    fake.finish();
    await drained;
    expect(done).toBe(true);
  });
});

describe("the multisampling of a scene's passes", () => {
  // The renderer's own samples say nothing of a pass that asks for its own.
  it("is seen as each pass asks for it, and is what the page takes away", () => {
    const probe = reach();
    const setUp = (samples: number) => {
      const node = new PassNode(PassNode.COLOR, new Scene(), new PerspectiveCamera(), { samples });
      (node as unknown as { _setupRenderTarget: (renderer: unknown) => void })._setupRenderTarget({ getOutputBufferType: () => 1016 });
      return node.renderTarget.samples;
    };

    expect(setUp(4)).toBe(4);
    expect(probe.seen.samples).toBe(4);
    probe.switches.passSamples = 0;
    expect(setUp(4)).toBe(0);
    expect(probe.seen.samples).toBe(4);
    probe.restore();
  });
});

describe("a pass switched off", () => {
  // three asks every pass to draw through its node frame, whichever addon it comes from: an
  // import of the addons here would change how the scene's own code is split.
  it("is seen, and is not drawn until it is switched on again", () => {
    const probe = reach();
    const frame = new NodeFrame();
    let drawn = 0;
    const node = { type: "BloomNode", getUpdateBeforeType: () => NodeUpdateType.FRAME, updateReference: () => node, updateBefore: () => void drawn++ };
    const draw = () => {
      frame.frameId++;
      (frame as unknown as { updateBeforeNode: (pass: unknown) => void }).updateBeforeNode(node);
    };

    probe.switches.off = "bloom";
    draw();
    expect([drawn, probe.seen.bloom, probe.seen.dof]).toEqual([0, true, false]);
    probe.switches.off = undefined;
    draw();
    expect(drawn).toBe(1);
    probe.restore();
  });
});
