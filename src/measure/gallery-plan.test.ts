import { describe, expect, it } from "vitest";
import { galleryPlan } from "./gallery-plan";

const phone = galleryPlan({ ratio: 2 });
const ids = (rows: ReturnType<typeof galleryPlan>) => rows.map((row) => row.id);
const row = (id: string) => phone.find((each) => each.id === id)!;

describe("the rows of the gallery's run", () => {
  it("starts from the shipped canvas at rest and ends by measuring it again, gliding too", () => {
    expect(ids(phone)[0]).toBe("shipped");
    expect(ids(phone).slice(-2)).toEqual(["again", "glide-again"]);
    expect(row("shipped").trial).toEqual({ drift: true });
    expect(row("again").trial).toEqual({ drift: true });
  });

  it("changes one thing in each row", () => {
    const rest = row("shipped");
    for (const each of phone.filter((one) => !one.glide)) {
      const changed = [
        ...Object.entries(each.trial).filter(([name, value]) => value !== rest.trial[name as keyof typeof rest.trial]),
        ...(each.asleep ? ["asleep"] : []),
        ...(each.noUpload ? ["noUpload"] : []),
        ...(each.noShadow ? ["noShadow"] : []),
      ];
      expect(changed.length, each.id).toBeLessThanOrEqual(1);
    }
    for (const each of phone.filter((one) => one.glide)) {
      const changed = Object.keys(each.trial).filter((name) => name !== "drift").length + Number(!!each.noUpload);
      expect(changed, each.id).toBeLessThanOrEqual(1);
      expect(each.trial.drift, each.id).toBe(false);
    }
  });

  it("has every row the question needs", () => {
    expect(ids(phone)).toEqual([
      "shipped", "held", "no-videos", "no-upload", "no-mirror", "no-light", "no-mist", "no-shadow", "ratio-1.5", "ratio-1", "asleep", "draws-2", "draws-4",
      "glide", "glide-no-videos", "glide-no-upload", "glide-ratio-1",
      "again", "glide-again",
    ]);
    expect(new Set(phone.map((each) => each.name)).size).toBe(phone.length);
  });

  it("offers no pixel ratio that is the shipped one, or finer than it", () => {
    expect(ids(galleryPlan({ ratio: 1.25 }))).toContain("ratio-1");
    expect(ids(galleryPlan({ ratio: 1.25 }))).not.toContain("ratio-1.5");
    expect(ids(galleryPlan({ ratio: 1 })).filter((id) => id.includes("ratio"))).toEqual([]);
  });
});
