import { describe, expect, it } from "vitest";
import { drawnInSoftware, mayDraw } from "./capability";

describe("whether a scene is started", () => {
  it("knows the renderers that draw without a graphics card", () => {
    for (const name of ["Google SwiftShader", "llvmpipe (LLVM 15.0.7, 256 bits)", "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))", "Microsoft Basic Render Driver", "softpipe", "Apple Software Renderer"]) {
      expect(drawnInSoftware(name), name).toBe(true);
    }
    for (const name of ["ANGLE (NVIDIA GeForce RTX 3060)", "Apple M2", "Mali-G78", "Adreno (TM) 730", "Intel(R) Iris(R) Xe Graphics", ""]) {
      expect(drawnInSoftware(name), name).toBe(false);
    }
  });

  it("is only with WebGL 2 on a graphics card, when data is not saved and no colours are forced", () => {
    const able = { renderer: "Apple M2", savesData: false, forcedColours: false };
    expect(mayDraw(able)).toBe(true);
    expect(mayDraw({ ...able, renderer: undefined })).toBe(false);
    expect(mayDraw({ ...able, renderer: "SwiftShader" })).toBe(false);
    expect(mayDraw({ ...able, savesData: true })).toBe(false);
    expect(mayDraw({ ...able, forcedColours: true })).toBe(false);
  });
});
