// Fifteen sample themes for the gallery, so that it can be built and tested before there
// are fifteen real ones: each is the fixture theme under another slug, name, mood, kinds
// and tone, with a sample preview of its own (previews/). Listed only with
// RUPA_FIXTURE=1 (src/themes/register.mts), never in a build without it; a build asked for
// more than fifteen shows them again (many.ts). They stand before the themes, so that
// adding one moves none of them in the gallery the tests drive.
import type { Kind, Mood, Theme, Tone } from "../../../src/engine/types";
import { theme as fixture } from "../theme/theme";
import { many, MOST } from "./many.mts";
import data from "./samples.json" with { type: "json" };

export const samples: Theme[] = many(data, MOST).map(({ slug, name, mood, kinds, tone, accent, traits }, i) => {
  // Its default palette carries its tone, and its accent.
  const first = fixture.palettes.find((palette) => palette.tone === (tone as Tone))!;
  return {
    ...fixture,
    slug,
    name,
    otherNames: [],
    order: i - MOST,
    mood: mood as Mood,
    kinds: kinds as Kind[],
    traits,
    palettes: [{ ...first, colours: { ...first.colours, accent: accent as [number, number, number] } }, ...fixture.palettes.filter((palette) => palette !== first)],
  };
});
