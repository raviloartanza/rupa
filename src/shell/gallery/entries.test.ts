import { describe, expect, it } from "vitest";
import { defaultLook } from "../../engine/look";
import { resolve } from "../../engine/resolve";
import type { Theme } from "../../engine/types";
import { theme as toyWorld } from "../../themes/toy-world/theme";
import { theme as fixture } from "../../../tests/fixtures/theme/theme";
import { PREVIEWS } from "../../previews";
import { entriesOf } from "./entries";

const preview = (view: string) => ({ video: `/previews/a-${view}.mp4`, still: `/previews/a-${view}.avif` });
const theme = (slug: string): Theme => ({ ...fixture, slug, name: `Name of ${slug}` });

describe("what the gallery is given of a theme", () => {
  it("is its names, labels, tone, accent, ground, and both previews with their sizes", () => {
    const [entry] = entriesOf([theme("a")], () => ({ desktop: preview("desktop"), mobile: preview("mobile") }));
    expect(entry).toEqual({
      slug: "a",
      name: "Name of a",
      otherNames: ["test theme"],
      traits: ["plain", "complete", "3D"],
      mood: "calm",
      kinds: ["work-tools", "developer-tools"],
      tone: "light",
      accent: "oklch(0.52 0.17 262)",
      ground: "oklch(0.965 0.006 255)",
      desktop: { ...preview("desktop"), width: PREVIEWS.desktop.width, height: PREVIEWS.desktop.height },
      mobile: { ...preview("mobile"), width: PREVIEWS.mobile.width, height: PREVIEWS.mobile.height },
    });
  });

  // The way in melts the panel into what the hero fills the window with (DESIGN.md, Into the theme).
  it("gives as ground what the hero fills the window with: Toy World's sky, not the paper under its story", () => {
    const [entry] = entriesOf([toyWorld], () => ({ desktop: preview("desktop"), mobile: preview("mobile") }));
    const tokens = resolve(toyWorld, defaultLook(toyWorld));
    expect(entry.ground).toBe(tokens["toy-world-sky"]);
    expect(entry.ground).not.toBe(tokens["color-ground"]);
  });

  it("leaves out a theme whose previews are not recorded yet", () => {
    const previews = (slug: string) => (slug === "b" ? { desktop: preview("desktop") } : {});
    expect(entriesOf([theme("a"), theme("b")], previews)).toEqual([]);
  });
});
