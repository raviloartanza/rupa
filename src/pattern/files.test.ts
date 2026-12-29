import { describe, expect, it } from "vitest";
import { addressed, promptFile } from "./files";

describe("a file a prompt has downloaded", () => {
  it("stands at an address that changes with its content, and only then", () => {
    expect(addressed("scene.js", "one")).toMatch(/^scene\.[0-9a-f]{8}\.js$/);
    expect(addressed("scene.js", "one")).toBe(addressed("scene.js", "one"));
    expect(addressed("scene.js", "one")).not.toBe(addressed("scene.js", "two"));
    expect(addressed("bench-colour.webp", "x")).toMatch(/^bench-colour\.[0-9a-f]{8}\.webp$/);
  });

  it("says its size in bytes and its whole SHA-256", () => {
    const file = promptFile("motion.js", "é\n", "the script");
    expect(file).toEqual({ name: "motion.js", at: addressed("motion.js", "é\n"), size: 3, sha256: expect.stringMatching(/^[0-9a-f]{64}$/), use: "the script" });
    expect(file.at).toContain(file.sha256.slice(0, 8));
  });
});
