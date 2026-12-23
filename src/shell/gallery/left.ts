// The place on the canvas that was left, with its search and filters, kept in this tab's
// storage while the visitor is inside a theme (PRD, FR-11). What is read back is checked
// like any other input (docs/SECURITY.md, Input Validation).
import type { Place } from "../../canvas/types";
import { readQuery, writeQuery } from "./find";

export const LEFT_KEY = "rupa.left";

export type Left = { place: Place; query: string };

/** Further from the middle than anyone drags. */
const FARTHEST = 1e6;
const near = (value: unknown): value is number => typeof value === "number" && Math.abs(value) <= FARTHEST;

export const writeLeft = (left: Left) => JSON.stringify(left);

export function readLeft(text: string | null): Left | null {
  let value: unknown;
  try {
    value = JSON.parse(text ?? "null");
  } catch {
    return null;
  }
  const { place, query } = (value ?? {}) as { place?: { column?: unknown; row?: unknown }; query?: unknown };
  const { column, row } = place ?? {};
  if (!near(column) || !near(row)) return null;
  return { place: { column, row }, query: typeof query === "string" ? writeQuery(readQuery(new URLSearchParams(query))) : "" };
}
