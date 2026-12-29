import { describe, expect, it } from "vitest";
import { plan, type Found } from "./plan";

/** A large screen's form, as Object Stage builds it. */
const full: Found = { ratio: 1.25, screen: 1.25, renderer: true, passes: true, dof: false, bloom: true, samples: 4, shadows: true, turns: true, calm: false, steps: 3, timer: true };
/** A phone's form: no passes, and multisampling on the screen itself. */
const phone: Found = { ...full, ratio: 2, screen: 3, passes: false, bloom: false };

const ids = (found: Found) => plan(found).map((each) => each.id);

describe("what is measured", () => {
  it("switches off each pass of a large screen's form, and takes its multisampling away", () => {
    expect(ids(full)).toEqual(["shipped", "ratio-1", "ratio-1.5", "no-bloom", "scene-only", "turning", "turning-old-shadow", "four", "again", "steps", "no-msaa"]);
  });

  it("looks at each screen of a scene's story at rest, after the hero", () => {
    expect(ids({ ...phone, stations: 3 }).slice(0, 4)).toEqual(["shipped", "station-1", "station-2", "ratio-1"]);
    expect(plan({ ...phone, stations: 3 })[2]).toMatchObject({ name: "At rest at station 2", station: 2 });
  });

  it("switches off depth of field where a scene has it, and adds multisampling where it has none", () => {
    expect(ids({ ...full, dof: true, samples: 0 })).toEqual(expect.arrayContaining(["no-dof", "msaa"]));
  });

  it("leaves out what a phone's form does not have, and takes its multisampling away instead", () => {
    expect(ids(phone)).toEqual(["shipped", "ratio-1", "ratio-1.5", "ratio-2.5", "turning", "turning-old-shadow", "four", "again", "steps", "no-msaa"]);
  });

  it("leaves the guide's row out where the guide is not on the page measured", () => {
    expect(ids({ ...phone, pressed: true, guided: false })).toContain("pressed");
    expect(ids({ ...phone, pressed: true, guided: false })).not.toContain("guide");
  });

  it("presses what a theme names, and scrolls its guide, where the theme names it", () => {
    expect(ids({ ...phone, pressed: true })).toEqual(["shipped", "ratio-1", "ratio-1.5", "ratio-2.5", "turning", "turning-old-shadow", "four", "again", "pressed", "guide", "steps", "no-msaa"]);
  });

  it("measures the pixel ratios 1, 1.5, and the screen's own up to 2 and to 2.5, each once and not the shipped one again", () => {
    const ratios = (found: Found) => plan(found).flatMap((each) => each.ratio ?? []);
    expect(ratios({ ...full, ratio: 1, screen: 1 })).toEqual([1.5]);
    expect(ratios({ ...full, ratio: 1.5, screen: 1.75 })).toEqual([1, 1.75]);
    expect(ratios({ ...full, ratio: 1.5, screen: 3 })).toEqual([1, 2, 2.5]);
    expect(ratios({ ...full, ratio: 2, screen: 3 })).toEqual([1, 1.5, 2.5]);
    expect(ratios({ ...full, ratio: 1.1, screen: 1.1 })).toEqual([1, 1.5]);
  });

  // There the scene draws once more by itself for each change, which would be timed too.
  it("leaves out the turning rows under reduced motion", () => {
    expect(ids({ ...full, calm: true }).filter((id) => id.startsWith("turning"))).toEqual([]);
  });

  it("measures only what can be reached of a scene that is not three's WebGPU renderer", () => {
    expect(ids({ ...full, renderer: false, passes: false, dof: false, bloom: false, shadows: false, turns: false, steps: 1, timer: false })).toEqual(["shipped", "again", "steps"]);
  });

  it("draws four times a frame as a row of its own only where the graphics card can be timed", () => {
    expect(ids({ ...full, timer: false })).not.toContain("four");
  });

  it("says which rows are a stand-in and not the shipped scene", () => {
    expect(plan(full).filter((each) => each.standIn).map((each) => each.id)).toEqual(["scene-only", "turning-old-shadow", "no-msaa"]);
  });

  it("takes the judge's steps last on the scene, so that nothing else is measured with them, and builds anew only after", () => {
    const list = plan(full);
    const built = list.findIndex((each) => each.fresh !== undefined);
    expect(list[built - 1].id).toBe("steps");
    expect(list.slice(built)).toHaveLength(1);
  });
});
