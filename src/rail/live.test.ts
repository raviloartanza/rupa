import { describe, expect, it } from "vitest";
import { drawnInSoftware } from "./live";

describe("a browser that draws WebGL without a graphics card", () => {
  it("is known by what it says it draws with", () => {
    for (const renderer of [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
      "ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL ES 3.2)",
      "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "softpipe",
      "Apple Software Renderer",
    ]) {
      expect(drawnInSoftware(renderer), renderer).toBe(true);
    }
  });

  it("is not a browser with a graphics card, or one that does not say", () => {
    for (const renderer of ["ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11)", "Apple GPU", "Mali-G78", ""]) {
      expect(drawnInSoftware(renderer), renderer).toBe(false);
    }
  });
});
