import { describe, expect, it } from "vitest";
import { fixture } from "../engine/fixture";
import { defaultSettings } from "../engine/settings";
import { isAltered, readArrangement } from "./storage";

const standard = defaultSettings(fixture);

describe("a stored fitting", () => {
  it("marks a theme when a setting differs from the default cut", () => {
    expect(isAltered(fixture, JSON.stringify({ ...standard, base: "night" }))).toBe(true);
    expect(isAltered(fixture, JSON.stringify({ accent: [0.6, 0.15, 250] }))).toBe(true);
  });

  it("marks nothing for the default cut or for what it cannot read", () => {
    for (const stored of [null, "", "{", "null", "[1,2]", JSON.stringify(standard), JSON.stringify({ base: "__proto__" })]) {
      expect(isAltered(fixture, stored), String(stored)).toBe(false);
    }
  });
});

describe("the arrangement", () => {
  it("is the rail unless the wall was chosen", () => {
    expect(readArrangement("wall")).toBe("wall");
    for (const stored of [null, "rail", "grid", "__proto__"]) expect(readArrangement(stored)).toBe("rail");
  });
});
