import { describe, expect, it } from "vitest";
import { readMode } from "./mode";

describe("the mode", () => {
  it("is Light or Dark only where storage says one of the two, else System", () => {
    expect(readMode("light")).toBe("light");
    expect(readMode("dark")).toBe("dark");
    for (const stored of ["system", "Dark", "", "javascript:alert(1)", null, undefined, 1, {}]) expect(readMode(stored)).toBe("system");
  });
});
