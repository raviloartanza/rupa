// The files a prompt has downloaded, each at an address with a hash of its content in it: what
// an address once gave it always gives, so a prompt copied before a release still works after it
// (PRD, FR-25). Runs at build time.
import { createHash } from "node:crypto";
import type { PromptFile } from "../engine/types";

export const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");

/** `<name>.<8 hex of its content>.<ending>`. */
export function addressed(name: string, data: Buffer | string) {
  const dot = name.indexOf(".");
  return `${name.slice(0, dot)}.${sha256(data).slice(0, 8)}${name.slice(dot)}`;
}

export const promptFile = (name: string, data: Buffer | string, use: string): PromptFile => ({ name, at: addressed(name, data), size: Buffer.byteLength(data), sha256: sha256(data), use });
