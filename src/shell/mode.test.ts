import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { MODE_SCRIPT, nextMode, readMode } from "./mode";

describe("the mode", () => {
  it("is System unless Day or Evening was chosen", () => {
    expect(readMode("day")).toBe("day");
    expect(readMode("evening")).toBe("evening");
    for (const stored of [null, undefined, "", "dark", "__proto__", 1]) expect(readMode(stored)).toBe("system");
  });

  it("changes the light at the first pull, whatever the system shows, and comes round to System", () => {
    expect([nextMode("system", false), nextMode("evening", false), nextMode("day", false)]).toEqual(["evening", "day", "system"]);
    expect([nextMode("system", true), nextMode("day", true), nextMode("evening", true)]).toEqual(["day", "evening", "system"]);
  });
});

describe("the script that sets the mode before the first paint", () => {
  const run = (getItem: (key: string) => string | null) => {
    const dataset: Record<string, string> = {};
    runInNewContext(MODE_SCRIPT, { localStorage: { getItem }, document: { documentElement: { dataset } } });
    return dataset;
  };

  it.each(["day", "evening"])("sets %s as it was stored", (mode) => {
    expect(run((key) => (key === "rupa.mode" ? mode : null))).toEqual({ mode });
  });

  it("sets nothing for System, a value it does not know, or a storage that refuses", () => {
    for (const stored of [null, "system", '"><script>', "toString"]) expect(run(() => stored)).toEqual({});
    expect(run(() => { throw new Error("SecurityError"); })).toEqual({});
  });
});
