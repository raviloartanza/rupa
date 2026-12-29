import { describe, expect, it } from "vitest";
import { fit } from "./prompt";

describe("what a shared part says to a theme that lacks something", () => {
  const text = 'Call `start(x{files|, { files: "/files" }})`.{files| `files` is their folder.}{scene| Draw it.}{pictures| Look.}';

  it("keeps it for a theme that has the thing", () => {
    expect(fit(text, { files: true, scene: true, pictures: true })).toBe('Call `start(x, { files: "/files" })`. `files` is their folder. Draw it. Look.');
  });

  it("drops it for one that has not", () => {
    expect(fit(text, { files: false, scene: true, pictures: false })).toBe("Call `start(x)`. Draw it.");
  });
});
