// The signs in which one icon takes another's place (DESIGN.md, Icons): all of them stand in
// that place, drawn by Lucide, and one alone is the one in force.
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CopySign, ModeSign, PlayPause } from "./icon";

/** The drawings of a sign, by Lucide's name, and whether each is the one in force. */
const drawings = (sign: ReactElement) =>
  [...renderToStaticMarkup(sign).matchAll(/<svg [^>]*>/g)].map(([svg]) => [svg.match(/lucide-([a-z0-9-]+)/)![1], svg.includes("data-now")]);

describe("a sign that changes", () => {
  it("is a pause while the previews run, and a play once they are paused", () => {
    expect(drawings(createElement(PlayPause, { paused: false }))).toEqual([["pause", true], ["play", false]]);
    expect(drawings(createElement(PlayPause, { paused: true }))).toEqual([["pause", false], ["play", true]]);
  });

  it("is a sheet to copy, and a tick once it is copied", () => {
    expect(drawings(createElement(CopySign, { copied: false }))).toEqual([["copy", true], ["check", false]]);
    expect(drawings(createElement(CopySign, { copied: true }))).toEqual([["copy", false], ["check", true]]);
  });

  it("is the sun, the moon, or the monitor of the mode in force", () => {
    for (const [mode, shown] of [["light", "sun"], ["dark", "moon"], ["system", "monitor"]] as const)
      expect(drawings(createElement(ModeSign, { mode })).filter(([, now]) => now)).toEqual([[shown, true]]);
  });
});
