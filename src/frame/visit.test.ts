import { describe, expect, it } from "vitest";
import { visit } from "./visit";

describe("what a visitor did, for the visit", () => {
  it("is kept for whoever comes after", () => {
    const planted = visit<string[]>([]);
    planted.write((was) => [...was, "harbour"]);
    planted.write((was) => [...was, "garden"]);
    expect(planted.read()).toEqual(["harbour", "garden"]);
  });

  it("is told to a watcher at once and on every write, until it stops", () => {
    const planted = visit(0);
    const seen: number[] = [];
    const stop = planted.watch((value) => void seen.push(value));
    planted.write((was) => was + 1);
    stop();
    planted.write((was) => was + 1);
    expect(seen).toEqual([0, 1]);
  });
});
