// What the shell and a frame say to each other (docs/ARCHITECTURE.md, API Contracts). Both
// are on the same origin; the receiver checks who sent a message, then its shape
// (docs/SECURITY.md, Trust Boundaries).
import { checkLook } from "./look";
import type { Look, Theme } from "./types";

/** `spread`: the new look comes in from the lower edge, where the dock is. `rupa:guide`: go
    to the guide, and the keyboard with it. `rupa:go`: the scene may start to build, unseen.
    `rupa:open`: the page is being seen, and what moves may begin. */
export type ToFrame = { type: "rupa:look"; look: Look; spread?: boolean } | { type: "rupa:pause"; paused: boolean } | { type: "rupa:guide" } | { type: "rupa:go" } | { type: "rupa:open" };

/** A key pressed inside the frame that the theme's page answers. */
export type FrameKey = "h" | "Escape";
/** `rupa:words`: the page stands with its words, its scene perhaps to come. `rupa:ready`: all
    of it is drawn. `rupa:touched`: the visitor's first press, wheel, or key in the frame, or
    touch of it. `rupa:guide`: whether the guide is in view. */
export type FromFrame = { type: "rupa:words" } | { type: "rupa:ready" } | { type: "rupa:touched" } | { type: "rupa:key"; key: FrameKey } | { type: "rupa:guide"; shown: boolean };

type Message = { origin: string; source: unknown; data: unknown };

/** The data of a message, if the peer's window sent it from our own origin. */
export function sentBy({ origin, source, data }: Message, ours: string, peer: object | null): Record<string, unknown> | undefined {
  if (!peer || origin !== ours || source !== peer) return;
  return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : undefined;
}

export function readToFrame(theme: Theme, data: Record<string, unknown>): ToFrame | undefined {
  if (data.type === "rupa:look") return { type: "rupa:look", look: checkLook(theme, data.look), spread: data.spread === true };
  if (data.type === "rupa:pause") return { type: "rupa:pause", paused: data.paused === true };
  if (data.type === "rupa:guide") return { type: "rupa:guide" };
  if (data.type === "rupa:go") return { type: "rupa:go" };
  if (data.type === "rupa:open") return { type: "rupa:open" };
}

export function readFromFrame(data: Record<string, unknown>): FromFrame | undefined {
  if (data.type === "rupa:words") return { type: "rupa:words" };
  if (data.type === "rupa:ready") return { type: "rupa:ready" };
  if (data.type === "rupa:touched") return { type: "rupa:touched" };
  if (data.type === "rupa:guide") return { type: "rupa:guide", shown: data.shown === true };
  if (data.type === "rupa:key" && (data.key === "h" || data.key === "Escape")) return { type: "rupa:key", key: data.key };
}
