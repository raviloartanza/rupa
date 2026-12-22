// What each page scored in the Lighthouse runs just made (tests/perf/lighthouserc.cjs), the
// median of its runs, printed whether or not a limit failed: a page close to a limit is seen
// before it fails a release by chance.
import { existsSync, readdirSync, readFileSync } from "node:fs";

type Report = {
  requestedUrl: string;
  categories: { performance: { score: number } };
  audits: Record<string, { numericValue?: number }>;
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};

export function figures(reports: readonly Report[]) {
  const pages = Map.groupBy(reports, (report) => new URL(report.requestedUrl).pathname);
  return [...pages]
    .map(([page, runs]) => {
      const of = (audit: string) => runs.map((run) => run.audits[audit].numericValue!);
      return {
        page,
        blocking: Math.round(median(of("total-blocking-time"))),
        runs: of("total-blocking-time").map(Math.round),
        paint: Math.round(median(of("largest-contentful-paint"))),
        shift: Number(median(of("cumulative-layout-shift")).toFixed(3)),
        score: Math.round(median(runs.map((run) => run.categories.performance.score)) * 100),
      };
    })
    .sort((a, b) => b.blocking - a.blocking);
}

const folder = ".lighthouseci";

/** A run's report, as Lighthouse CI names it: the time, and since it can repeat, a number. */
export const isReport = (file: string) => /^lhr-\d+(-\d+)?\.json$/.test(file);

if (import.meta.main && existsSync(folder)) {
  const reports = readdirSync(folder)
    .filter(isReport)
    .map((file) => JSON.parse(readFileSync(`${folder}/${file}`, "utf8")) as Report);
  if (!reports.length) console.log(`no report in ${folder}`);
  for (const { page, blocking, runs, paint, shift, score } of figures(reports)) {
    console.log(`${page}\tblocking ${blocking} ms (${runs.join(", ")})\tpaint ${paint} ms\tshift ${shift}\tscore ${score}`);
  }
}
