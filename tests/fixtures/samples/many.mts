// The samples past their number (RUPA_SAMPLES), for a gallery of as many themes as it is
// built to hold (PRD, NFR-03): the same again, each under a slug and a name of its own.
// Read by samples.ts and by src/themes/register.mts, which copies their pictures.

/** The most themes the gallery is built for. */
export const MOST = 100;

export function many<Sample extends { slug: string; name: string }>(samples: readonly Sample[], count: number): Sample[] {
  return Array.from({ length: samples.length ? Math.min(count, MOST) : 0 }, (_, i) => {
    const sample = samples[i % samples.length];
    const round = Math.floor(i / samples.length) + 1;
    return round === 1 ? sample : { ...sample, slug: `${sample.slug}-${round}`, name: `${sample.name} ${round}` };
  });
}
