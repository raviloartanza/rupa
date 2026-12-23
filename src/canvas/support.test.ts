import { describe, expect, it } from "vitest";
import { refusal } from "./support";

const fine = { webgl: "ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics, OpenGL 4.6)", savesData: false, forcedColours: false, trusted: false };

describe("refusal", () => {
  it("lets the canvas run on a graphics card", () => {
    expect(refusal(fine)).toBeNull();
    expect(refusal({ ...fine, webgl: "Apple GPU" })).toBeNull();
  });

  it("names why it does not: no WebGL, drawn in software, data saved, forced colours", () => {
    expect(refusal({ ...fine, webgl: null })).toBe("no-webgl");
    for (const software of [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
      "llvmpipe (LLVM 19.1.1, 256 bits)",
      "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)",
    ]) {
      expect(refusal({ ...fine, webgl: software }), software).toBe("software");
    }
    expect(refusal({ ...fine, savesData: true })).toBe("saves-data");
    expect(refusal({ ...fine, forcedColours: true })).toBe("forced-colours");
  });

  it("takes the word of a test that there is a graphics card, but not that there is WebGL", () => {
    expect(refusal({ ...fine, webgl: "llvmpipe", trusted: true })).toBeNull();
    expect(refusal({ ...fine, webgl: null, trusted: true })).toBe("no-webgl");
  });
});
