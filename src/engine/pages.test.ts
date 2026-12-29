import { describe, expect, it } from "vitest";
import { intoGuide, pageOfAddress, pagesOf, readPage, themeAddress } from "./pages";

describe("the pages of a theme", () => {
  it("are its landing page, its dashboard where it has one, and its docs where it has a guide, in that order", () => {
    expect(pagesOf({})).toEqual(["landing"]);
    expect(pagesOf({ docs: true })).toEqual(["landing", "docs"]);
    expect(pagesOf({ docs: true, dashboard: true })).toEqual(["landing", "dashboard", "docs"]);
  });

  it("has an address each, the landing page the theme's own", () => {
    expect(themeAddress("toy-world", "landing")).toBe("/themes/toy-world");
    expect(themeAddress("toy-world", "dashboard")).toBe("/themes/toy-world/dashboard");
    expect(themeAddress("toy-world", "docs")).toBe("/themes/toy-world/docs");
  });

  it("is read from an address, with or without its last slash, and else is the landing page", () => {
    const all = pagesOf({ docs: true, dashboard: true });
    expect(pageOfAddress("/themes/toy-world/dashboard", "toy-world", all)).toBe("dashboard");
    expect(pageOfAddress("/themes/toy-world/docs/", "toy-world", all)).toBe("docs");
    expect(pageOfAddress("/themes/toy-world", "toy-world", all)).toBe("landing");
    expect(pageOfAddress("/themes/toy-world/studio", "toy-world", all)).toBe("landing");
    expect(pageOfAddress("/themes/toy-worlds/docs", "toy-world", all)).toBe("landing");
    expect(pageOfAddress("/themes/toy-world/dashboard", "toy-world", pagesOf({ docs: true }))).toBe("landing");
  });

  it("takes from a message only a page the theme has, and no other value", () => {
    const has = pagesOf({ docs: true });
    expect(readPage("docs", has)).toBe("docs");
    for (const hostile of ["dashboard", "DOCS", "docs ", "__proto__", "constructor", "", 0, null, undefined, { page: "docs" }, ["docs"]]) expect(readPage(hostile, has)).toBeUndefined();
  });

  it("knows a link into the guide, as it was before the guide had a page of its own", () => {
    for (const hash of ["#guide", "#guide-colours", "#guide-empty-state"]) expect(intoGuide(hash)).toBe(true);
    for (const hash of ["", "#top", "#guidebook", "#guide-<script>", "#guide colours", "#Guide"]) expect(intoGuide(hash)).toBe(false);
  });
});
