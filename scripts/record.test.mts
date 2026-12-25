import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { keep, named } from "./record.mts";

let folder = "";
afterEach(() => folder && rmSync(folder, { recursive: true, force: true }));

describe("a recorded picture", () => {
  it("is named by what it holds, and takes the place of the one before", () => {
    folder = mkdtempSync(join(tmpdir(), "record-"));
    writeFileSync(join(folder, "one-still-wide.00000000.avif"), "before");
    writeFileSync(join(folder, "one-still-tall.11111111.avif"), "another view");
    const file = keep(folder, "one-still-wide", "avif", Buffer.from("after"));
    expect(file).toMatch(/^one-still-wide\.[0-9a-f]{8}\.avif$/);
    expect(readdirSync(folder).sort()).toEqual(["one-still-tall.11111111.avif", file].sort());
    expect(readFileSync(join(folder, file), "utf8")).toBe("after");
  });

  it("gives its new name to the page that named the one before", () => {
    const page = 'wide: "/previews/one-still-wide.00000000.avif", tall: "/previews/one-still-tall.11111111.avif"';
    expect(named(page, ["one-still-wide.abcdef01.avif"])).toBe('wide: "/previews/one-still-wide.abcdef01.avif", tall: "/previews/one-still-tall.11111111.avif"');
    expect(named("no still is named here", ["one-still-wide.abcdef01.avif"])).toBe("no still is named here");
  });
});
