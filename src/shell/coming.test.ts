import { describe, expect, it } from "vitest";
import { themes } from "../themes";
import { COMING, comingAfter, slugOf } from "./coming";

describe("the themes still to come", () => {
  it("are named as their folders will be", () => {
    expect(["Art Deco", "Retro OS", "Y2K Chrome", "Swiss"].map(slugOf)).toEqual(["art-deco", "retro-os", "y2k-chrome", "swiss"]);
  });

  it("are each listed once, with a mood", () => {
    expect(new Set(COMING.map(([name]) => slugOf(name))).size).toBe(COMING.length);
    for (const [, mood] of COMING) expect(mood).toMatch(/^(calm|refined|bold|playful|retro|futuristic|technical)$/);
  });

  it("leave the list by themselves once a theme with their slug exists", () => {
    expect(comingAfter([]).length).toBe(COMING.length);
    expect(comingAfter([{ slug: "swiss" }]).map(({ slug }) => slug)).not.toContain("swiss");
    expect(comingAfter([{ slug: "swiss" }]).length).toBe(COMING.length - 1);
    const built = new Set(themes.map(({ slug }) => slug));
    expect(comingAfter(themes).filter(({ slug }) => built.has(slug))).toEqual([]);
  });

  it("make fifteen with the themes there are", () => {
    expect(themes.length + comingAfter(themes).length).toBe(15);
  });
});
