// What the gallery is given of each theme: plain data, so that the server can hand it to
// the page without the theme's tokens, palettes, or pairs.
import { formatOklch } from "../../engine/colour";
import type { Kind, Mood, Theme, Tone } from "../../engine/types";
import type { Preview, Previews } from "../../themes";

export type Picture = Preview & { width: number; height: number };

export type Entry = {
  slug: string;
  name: string;
  otherNames: string[];
  traits: string[];
  kinds: Kind[];
  mood: Mood;
  /** Of the default look. */
  tone: Tone;
  /** The default look's accent: the light of the room while this theme is in front. */
  accent: string;
  desktop: Picture;
  mobile: Picture;
};

/** The sizes the recorder draws each view in (docs/ARCHITECTURE.md, Previews). */
export const SIZES = { desktop: { width: 1280, height: 800 }, mobile: { width: 540, height: 1168 } } as const;

/** A theme stands in the gallery once both its previews are recorded. */
export function entriesOf(themes: readonly Theme[], previewsOf: (slug: string) => Previews): Entry[] {
  return themes.flatMap((theme) => {
    const { desktop, mobile } = previewsOf(theme.slug);
    if (!desktop || !mobile) return [];
    const { slug, name, otherNames, traits, kinds, mood } = theme;
    const palette = theme.palettes[0];
    return [
      {
        slug,
        name,
        otherNames,
        traits,
        kinds,
        mood,
        tone: palette.tone,
        accent: formatOklch(palette.colours.accent),
        desktop: { ...desktop, ...SIZES.desktop },
        mobile: { ...mobile, ...SIZES.mobile },
      },
    ];
  });
}
