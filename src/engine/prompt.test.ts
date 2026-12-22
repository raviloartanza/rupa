import { describe, expect, it } from "vitest";
import { designDocument } from "./document";
import { fixture, fixturePattern } from "./fixture";
import { prompt } from "./prompt";
import { resolve } from "./resolve";
import { defaultSettings } from "./settings";

const tokens = resolve(fixture, defaultSettings(fixture));
const text = prompt(fixturePattern, tokens);

describe("the prompt", () => {
  it("is the task, the design document between its two marks, then the build order and the checks", () => {
    const at = ["# Task\n\nBuild Fixture in this project.", "<!-- DESIGN.md starts -->\n---\n", "\n<!-- DESIGN.md ends -->", "# Build order and checklist"].map((part) => text.indexOf(part));
    expect(at.every((position) => position >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(text).toContain(designDocument(fixturePattern, tokens).trimEnd());
  });

  it("asks its checks, the shared ones first", () => {
    expect(text).toContain("- [ ] Text is readable.\n- [ ] The paper is warm.");
  });
});
