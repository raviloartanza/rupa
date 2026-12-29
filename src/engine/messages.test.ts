import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { readFromFrame, readToFrame, sentBy } from "./messages";

const origin = "https://rupa.piloo.site";
const peer = {} as object;

describe("who a message is from", () => {
  it("is heard from the peer's window on the shell's own origin, and from no other", () => {
    expect(sentBy({ origin, source: peer, data: { type: "x" } }, origin, peer)).toEqual({ type: "x" });
    expect(sentBy({ origin: "https://evil.example", source: peer, data: {} }, origin, peer)).toBeUndefined();
    expect(sentBy({ origin, source: {}, data: {} }, origin, peer)).toBeUndefined();
    expect(sentBy({ origin, source: peer, data: {} }, origin, null)).toBeUndefined();
    expect(sentBy({ origin, source: null, data: {} }, origin, null)).toBeUndefined();
    for (const data of [null, undefined, "rupa:look", 3]) expect(sentBy({ origin, source: peer, data }, origin, peer)).toBeUndefined();
  });
});

describe("what a frame takes from the shell", () => {
  it("is a look, parsed again, whether to pause, which page to show, that its scene may build, or that it is seen", () => {
    expect(readToFrame(theme, { type: "rupa:look", look: { palette: "night", pair: "buoy" }, spread: true })).toEqual({ type: "rupa:look", look: { palette: "night", pair: "buoy" }, spread: true });
    expect(readToFrame(theme, { type: "rupa:look", look: { palette: "</style>", pair: 4 }, spread: "yes" })).toEqual({ type: "rupa:look", look: { palette: "chalk", pair: "plain" }, spread: false });
    expect(readToFrame(theme, { type: "rupa:pause", paused: true })).toEqual({ type: "rupa:pause", paused: true });
    expect(readToFrame(theme, { type: "rupa:pause", paused: "true" })).toEqual({ type: "rupa:pause", paused: false });
    expect(readToFrame(theme, { type: "rupa:page", page: "docs", at: "once" })).toEqual({ type: "rupa:page", page: "docs" });
    for (const page of ["studio", "__proto__", "", 2, null, undefined, ["docs"]]) expect(readToFrame(theme, { type: "rupa:page", page })).toBeUndefined();
    expect(readToFrame(theme, { type: "rupa:go", at: "once" })).toEqual({ type: "rupa:go" });
    expect(readToFrame(theme, { type: "rupa:open", at: "once" })).toEqual({ type: "rupa:open" });
    for (const data of [{}, { type: "rupa:ready" }, { type: "rupa:words" }, { type: "eval", code: "alert(1)" }]) expect(readToFrame(theme, data)).toBeUndefined();
  });
});

describe("what the shell takes from a frame", () => {
  it("is that its words stand, that it is ready, the way to a page, an asking for one, that it was used, or one of two keys", () => {
    expect(readFromFrame({ type: "rupa:words" })).toEqual({ type: "rupa:words" });
    expect(readFromFrame({ type: "rupa:moving", page: "dashboard" })).toEqual({ type: "rupa:moving", page: "dashboard" });
    expect(readFromFrame({ type: "rupa:ask", page: "docs", url: "https://evil.example" })).toEqual({ type: "rupa:ask", page: "docs" });
    for (const type of ["rupa:moving", "rupa:ask"]) for (const page of ["/themes/x", "constructor", "", 1, undefined]) expect(readFromFrame({ type, page })).toBeUndefined();
    expect(readFromFrame({ type: "rupa:used", at: 3 })).toEqual({ type: "rupa:used" });
    expect(readFromFrame({ type: "rupa:ready" })).toEqual({ type: "rupa:ready" });
    expect(readFromFrame({ type: "rupa:key", key: "h" })).toEqual({ type: "rupa:key", key: "h" });
    expect(readFromFrame({ type: "rupa:key", key: "Escape" })).toEqual({ type: "rupa:key", key: "Escape" });
    for (const data of [{}, { type: "rupa:key", key: "Enter" }, { type: "rupa:look" }, { type: "rupa:go" }]) expect(readFromFrame(data)).toBeUndefined();
  });
});
