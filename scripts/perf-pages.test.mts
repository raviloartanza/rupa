import { describe, expect, it } from "vitest";
import { pagesOf, shardOf } from "./perf-pages.mts";

const routes = { "/": {}, "/_not-found": {}, "/apple-icon.png": {}, "/themes/b": {}, "/themes/a": {}, "/frame/a/app": {} };

describe("the pages the performance checks measure", () => {
  it("are the gallery and the page of every theme the build made", () => {
    expect(pagesOf({ routes })).toEqual(["/", "/themes/a", "/themes/b"]);
  });

  it("leave out the samples that fill the gallery, which are all the fixture's one page", () => {
    expect(pagesOf({ routes: { "/": {}, "/themes/fixture": {}, "/themes/sample-paper": {} } })).toEqual(["/", "/themes/fixture"]);
  });

  it("are shared out over jobs so that each is measured once", () => {
    const pages = ["/", "/themes/a", "/themes/b", "/themes/c", "/themes/d"];
    const shares = [1, 2].map((job) => shardOf(pages, `${job}/2`));
    expect(shares).toEqual([["/", "/themes/b", "/themes/d"], ["/themes/a", "/themes/c"]]);
  });

  it("are all of them when no share is asked for", () => {
    expect(shardOf(["/", "/themes/a"], undefined)).toEqual(["/", "/themes/a"]);
  });

  it("give a job without a page of its own one to measure again", () => {
    expect(shardOf(["/"], "2/2")).toEqual(["/"]);
    expect(shardOf(["/", "/themes/a"], "4/4")).toEqual(["/themes/a"]);
  });

  it("refuse a share that is not one", () => {
    expect(() => shardOf(["/"], "3/2")).toThrow(/share/);
    expect(() => shardOf(["/"], "half")).toThrow(/share/);
  });
});
