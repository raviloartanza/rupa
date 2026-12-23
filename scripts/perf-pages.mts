// The pages `npm run test:perf` measures (tests/perf/lighthouserc.cjs): the gallery and
// the page of every theme, read from what the build made of the list of themes,
// so that a new theme is measured without a change here. CI shares them out over jobs.
// The samples of a build with the fixture are the fixture's page fifteen times: it is
// measured once, as the fixture's.

export function pagesOf(manifest: { routes: Record<string, unknown> }) {
  return Object.keys(manifest.routes)
    .filter((route) => route === "/" || (route.startsWith("/themes/") && !route.startsWith("/themes/sample-")))
    .sort();
}

/**
 * The pages of one job of several, asked for as "2/4"; all of them when nothing is asked.
 * With fewer pages than jobs, a job without a page of its own measures one again, so that
 * the number of jobs can stay as it is while themes are added.
 */
export function shardOf(pages: readonly string[], share: string | undefined) {
  if (!share) return [...pages];
  const [job, jobs] = share.split("/").map(Number);
  if (!(Number.isInteger(job) && Number.isInteger(jobs) && job >= 1 && job <= jobs)) throw new Error(`not a share: ${share}`);
  const mine = pages.filter((_, i) => i % jobs === job - 1);
  return mine.length ? mine : [pages[(job - 1) % pages.length]];
}
