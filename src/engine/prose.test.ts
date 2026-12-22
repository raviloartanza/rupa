import { describe, expect, it } from "vitest";
import { checklist, sections } from "./prose";

describe("prose by its headings", () => {
  it("gives the text under each heading of one level, deeper ones inside it", () => {
    const text = "# Title\n\nAside.\n\n## Overview\n\nSoft.\n\n## Layout\n\n### The landing page\n\nWide.\n";
    expect(sections(text)).toEqual({ Overview: "Soft.", Layout: "### The landing page\n\nWide." });
    expect(sections(sections(text).Layout, 3)).toEqual({ "The landing page": "Wide." });
  });

  it("does not take a heading inside a fence", () => {
    expect(sections("## A\n\n```md\n## not one\n```\n")).toEqual({ A: "```md\n## not one\n```" });
  });

  it("reads the unticked lines of a task list", () => {
    expect(checklist("Intro.\n\n- [ ] Is it flat?\n- [ ] Is it still?\n- Not one.\n")).toEqual(["Is it flat?", "Is it still?"]);
  });
});
