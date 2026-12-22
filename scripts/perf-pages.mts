// The pages `npm run test:perf` measures (tests/perf/lighthouserc.cjs): the gallery and
// the fitting room of every theme, read from what the build made of the list of themes,
// so that a new theme is measured without a change here. CI shares them out over jobs.

export function pagesOf(manifest: { routes: Record<string, unknown> }) {
  return Object.keys(manifest.routes)
    .filter((route) => route === "/" || route.startsWith("/themes/"))
    .sort();
}

/** The pages of one job of several, asked for as "2/4"; all of them when nothing is asked. */
export function shardOf(pages: readonly string[], share: string | undefined) {
  if (!share) return [...pages];
  const [job, jobs] = share.split("/").map(Number);
  if (!(Number.isInteger(job) && Number.isInteger(jobs) && job >= 1 && job <= jobs)) throw new Error(`not a share: ${share}`);
  const mine = pages.filter((_, i) => i % jobs === job - 1);
  if (!mine.length) throw new Error(`no page for share ${share}`);
  return mine;
}
