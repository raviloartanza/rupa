import { describe, expect, it } from "vitest";
import { versionText } from "./version";

const stamp = (commit: string, release: string) => ({ commit, release });
const AS_WRITTEN = stamp("$Format:%h$", "$Format:%(describe:tags=true,match=v*)$");

describe("the version in the footer", () => {
  it("is the release a build was made from, and on staging the commit too", () => {
    expect(versionText(stamp("abc1234", "v1.2.0"), false)).toBe("v1.2.0");
    expect(versionText(stamp("abc1234", "v1.2.0"), true)).toBe("v1.2.0 · abc1234");
  });
  it("names the last release when the build stands past it", () => {
    expect(versionText(stamp("abc1234", "v1.2.0-3-gabc1234"), true)).toBe("v1.2.0 · abc1234");
    expect(versionText(stamp("abc1234", "v1.2.0-3-gabc1234"), false)).toBe("v1.2.0");
  });
  it("is the commit where nothing has been released yet", () => {
    expect(versionText(stamp("abc1234", ""), true)).toBe("abc1234");
    expect(versionText(stamp("abc1234", ""), false)).toBe("abc1234");
  });
  it("says so of a build that no archive stamped", () => {
    expect(versionText(AS_WRITTEN, false)).toBe("dev");
    expect(versionText(AS_WRITTEN, true)).toBe("dev");
  });
});
