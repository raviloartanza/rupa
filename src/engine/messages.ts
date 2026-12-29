// What the shell and a frame say to each other (docs/ARCHITECTURE.md, API Contracts). Both
// are on the same origin; the receiver checks who sent a message, then its shape
// (docs/SECURITY.md, Trust Boundaries).
import { checkLook } from "./look";
import { PAGES, readPage, type Page } from "./pages";
import type { Look, Theme } from "./types";

/** `spread`: the new look comes in from the lower edge, where the dock is. `rupa:page`: show
    this page of the theme. `rupa:go`: the scene may start to build, unseen. `rupa:open`: the
    page is being seen, and what moves may begin. */
export type ToFrame = { type: "rupa:look"; look: Look; spread?: boolean } | { type: "rupa:pause"; paused: boolean } | { type: "rupa:page"; page: Page } | { type: "rupa:go" } | { type: "rupa:open" };

/** A key pressed inside the frame that the theme's page answers. */
export type FrameKey = "h" | "Escape";
/** `rupa:words`: the page stands with its words, its scene perhaps to come. `rupa:ready`: all
    of it is drawn. `rupa:moving`: the way to a page has begun, or been turned back to it.
    `rupa:ask`: something in a page asks for another. `rupa:used`: the page was scrolled or
    pressed. */
export type FromFrame = { type: "rupa:words" } | { type: "rupa:ready" } | { type: "rupa:key"; key: FrameKey } | { type: "rupa:moving"; page: Page } | { type: "rupa:ask"; page: Page } | { type: "rupa:used" };

type Message = { origin: string; source: unknown; data: unknown };

/** The data of a message, if the peer's window sent it from our own origin. */
export function sentBy({ origin, source, data }: Message, ours: string, peer: object | null): Record<string, unknown> | undefined {
  if (!peer || origin !== ours || source !== peer) return;
  return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : undefined;
}

export function readToFrame(theme: Theme, data: Record<string, unknown>): ToFrame | undefined {
  if (data.type === "rupa:look") return { type: "rupa:look", look: checkLook(theme, data.look), spread: data.spread === true };
  if (data.type === "rupa:pause") return { type: "rupa:pause", paused: data.paused === true };
  if (data.type === "rupa:page") {
    const page = readPage(data.page, PAGES);
    return page && { type: "rupa:page", page };
  }
  if (data.type === "rupa:go") return { type: "rupa:go" };
  if (data.type === "rupa:open") return { type: "rupa:open" };
}

export function readFromFrame(data: Record<string, unknown>): FromFrame | undefined {
  if (data.type === "rupa:words") return { type: "rupa:words" };
  if (data.type === "rupa:ready") return { type: "rupa:ready" };
  if (data.type === "rupa:moving" || data.type === "rupa:ask") {
    const page = readPage(data.page, PAGES);
    return page && { type: data.type, page };
  }
  if (data.type === "rupa:used") return { type: "rupa:used" };
  if (data.type === "rupa:key" && (data.key === "h" || data.key === "Escape")) return { type: "rupa:key", key: data.key };
}
