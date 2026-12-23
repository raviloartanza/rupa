import { describe, expect, it } from "vitest";
import { readLeft, writeLeft } from "./left";

describe("the place the visitor left", () => {
  it("is kept with its search and filters", () => {
    const left = { place: { column: 2.5, row: -3 }, query: "?kind=shops" };
    expect(readLeft(writeLeft(left))).toEqual(left);
  });

  // docs/SECURITY.md, Input Validation: sessionStorage is read like any other input.
  it.each([
    null,
    "",
    "not json",
    "null",
    "[]",
    "{}",
    '{"place":null}',
    '{"place":{"column":"1","row":2}}',
    '{"place":{"column":1}}',
    '{"place":{"column":1e999,"row":0}}',
    '{"place":{"column":10000001,"row":0}}',
    '{"__proto__":{"place":{"column":1,"row":1}}}',
  ])("is nothing for %s", (text) => {
    expect(readLeft(text)).toBeNull();
  });

  it("keeps only what the gallery's own parser knows of the search", () => {
    const read = (query: unknown) => readLeft(JSON.stringify({ place: { column: 0, row: 0 }, query, more: 1 }));
    expect(read("?kind=shops&evil=<img>")?.query).toBe("?kind=shops");
    expect(read(42)).toEqual({ place: { column: 0, row: 0 }, query: "" });
    expect(read(`?q=${"y".repeat(10_000)}`)?.query).toBe(`?q=${"y".repeat(60)}`);
  });
});
