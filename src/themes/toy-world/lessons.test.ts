// The studio's lessons: what stands where on the planet, and what may be done with each.
import { describe, expect, it } from "vitest";
import { add, finished, freeSpots, LESSONS, matches, missing, publish, put, SPOTS, stands, stateOf, takeOff, weekTotal, type Lesson } from "./lessons";

const of = (lessons: Lesson[], id: string) => lessons.find((one) => one.id === id)!;

describe("the studio's lessons", () => {
  it("has about a dozen, each with a name, a place of its own or none, and no two on one spot", () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(12);
    const taken = LESSONS.map((lesson) => lesson.spot).filter(Boolean);
    expect(new Set(taken).size).toBe(taken.length);
    expect(new Set(LESSONS.map((lesson) => lesson.id)).size).toBe(LESSONS.length);
    expect(LESSONS.filter((lesson) => stateOf(lesson) === "draft").length).toBeGreaterThan(0);
    expect(LESSONS.filter((lesson) => stateOf(lesson) === "box").length).toBeGreaterThan(0);
  });

  it("publishes a draft that is ready, and leaves one that is not as it was", () => {
    expect(missing(of(LESSONS, "bridge"))).toEqual([]);
    expect(stateOf(of(publish(LESSONS, "bridge"), "bridge"))).toBe("published");
    expect(missing(of(LESSONS, "owl"))).toEqual(["aloud"]);
    expect(publish(LESSONS, "owl")).toBe(LESSONS);
  });

  it("puts a lesson out of the box onto a free spot as a draft, and onto no other", () => {
    const [free] = freeSpots(LESSONS, "shadows");
    const after = put(LESSONS, "shadows", free);
    expect(of(after, "shadows").spot).toBe(free);
    expect(stateOf(of(after, "shadows"))).toBe("draft");
    expect(freeSpots(after, "seeds")).not.toContain(free);
    expect(put(after, "seeds", free)).toBe(after);
    expect(put(LESSONS, "shadows", "nowhere")).toBe(LESSONS);
    expect(put(LESSONS, "shadows", of(LESSONS, "bridge").spot)).toBe(LESSONS);
  });

  it("takes a lesson off the planet into the box, and lets one of the four go back to its own place alone", () => {
    const off = takeOff(LESSONS, "harbour");
    expect(stateOf(of(off, "harbour"))).toBe("box");
    expect(freeSpots(off, "harbour")[0]).toBe("harbour");
    expect(freeSpots(off, "shadows")).not.toContain("harbour");
    expect(of(put(off, "harbour", "harbour"), "harbour").spot).toBe("harbour");
  });

  it("adds a new lesson to the box, each with an id of its own", () => {
    const twice = add(add(LESSONS));
    expect(twice.length).toBe(LESSONS.length + 2);
    expect(new Set(twice.map((lesson) => lesson.id)).size).toBe(twice.length);
    expect(stateOf(twice.at(-1)!)).toBe("box");
    expect(missing(twice.at(-1)!)).toEqual(["words", "aloud", "place"]);
  });

  it("tells the planet what stands where: a building or a building site, the children there, this week's flags", () => {
    const told = stands(LESSONS);
    expect(told[of(LESSONS, "bridge").spot]).toMatchObject({ kind: "bridge", site: true, figures: 0, flags: 0 });
    expect(told.harbour).toMatchObject({ site: false, figures: 3, flags: 3 });
    expect(told).not.toHaveProperty("shadows");
    expect(Object.values(told).every((one) => one.figures <= 5 && one.flags <= 5)).toBe(true);
    // A place without its lesson is taken from the planet.
    expect(stands(takeOff(LESSONS, "harbour")).harbour).toMatchObject({ away: true });
    for (const spot of Object.keys(told)) expect(["harbour", "observatory", "garden", "workshop", ...Object.keys(SPOTS)]).toContain(spot);
  });

  it("raises a flag over a lesson as it is published, before anyone has finished it", () => {
    const after = publish(LESSONS, "bridge");
    expect(stands(after)[of(after, "bridge").spot]).toMatchObject({ site: false, flags: 1 });
  });

  it("counts a flag planted on the landing page as finished just now, once", () => {
    const after = finished(LESSONS, ["garden"]);
    expect(of(after, "garden").week).toBe(of(LESSONS, "garden").week + 1);
    expect(of(after, "garden").lately[0]).toEqual(["You", "just now"]);
    expect(finished(after, ["garden"])).toBe(after);
    expect(weekTotal(after)).toBe(weekTotal(LESSONS) + 1);
    expect(finished(LESSONS, ["nowhere"])).toBe(LESSONS);
  });

  it("finds lessons by words, state, and age, all at once", () => {
    const found = (query: string, state = "all", age = "all") => LESSONS.filter((lesson) => matches(lesson, query, state, age)).map((lesson) => lesson.id);
    expect(found("bridge")).toEqual(["bridge"]);
    expect(found("noor", "published")).toContain("garden");
    expect(found("", "box")).toEqual(["shadows", "seeds"]);
    expect(found("", "all", "4–5").every((id) => of(LESSONS, id).age === "4–5")).toBe(true);
    expect(found("zzz")).toEqual([]);
  });
});
