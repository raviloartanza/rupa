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
  it("is a look, parsed again, or whether to pause", () => {
    expect(readToFrame(theme, { type: "rupa:look", look: { palette: "night", pair: "buoy" }, spread: true })).toEqual({ type: "rupa:look", look: { palette: "night", pair: "buoy" }, spread: true });
    expect(readToFrame(theme, { type: "rupa:look", look: { palette: "</style>", pair: 4 }, spread: "yes" })).toEqual({ type: "rupa:look", look: { palette: "chalk", pair: "plain" }, spread: false });
    expect(readToFrame(theme, { type: "rupa:pause", paused: true })).toEqual({ type: "rupa:pause", paused: true });
    expect(readToFrame(theme, { type: "rupa:pause", paused: "true" })).toEqual({ type: "rupa:pause", paused: false });
    expect(readToFrame(theme, { type: "rupa:guide", shown: "anything" })).toEqual({ type: "rupa:guide" });
    for (const data of [{}, { type: "rupa:ready" }, { type: "eval", code: "alert(1)" }]) expect(readToFrame(theme, data)).toBeUndefined();
  });
});

describe("what the shell takes from a frame", () => {
  it("is that it is ready, whether its guide is in view, or one of two keys", () => {
    expect(readFromFrame({ type: "rupa:guide", shown: true })).toEqual({ type: "rupa:guide", shown: true });
    expect(readFromFrame({ type: "rupa:guide", shown: "true" })).toEqual({ type: "rupa:guide", shown: false });
    expect(readFromFrame({ type: "rupa:ready" })).toEqual({ type: "rupa:ready" });
    expect(readFromFrame({ type: "rupa:key", key: "h" })).toEqual({ type: "rupa:key", key: "h" });
    expect(readFromFrame({ type: "rupa:key", key: "Escape" })).toEqual({ type: "rupa:key", key: "Escape" });
    for (const data of [{}, { type: "rupa:key", key: "Enter" }, { type: "rupa:look" }]) expect(readFromFrame(data)).toBeUndefined();
  });
});
