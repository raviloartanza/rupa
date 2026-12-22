import { describe, expect, it } from "vitest";
import { figures, isReport } from "./perf-figures.mts";

const report = (path: string, blocking: number) => ({
  requestedUrl: `http://127.0.0.1:3100${path}`,
  categories: { performance: { score: 0.95 } },
  audits: {
    "total-blocking-time": { numericValue: blocking },
    "largest-contentful-paint": { numericValue: 2000.4 },
    "cumulative-layout-shift": { numericValue: 0.0123 },
  },
});

describe("the figures of the performance runs", () => {
  it("are each page's median of its runs, the longest blocking first", () => {
    const rows = figures([report("/", 10), report("/themes/a", 293), report("/themes/a", 147.5), report("/themes/a", 218.5)]);
    expect(rows.map((row) => [row.page, row.blocking, row.runs])).toEqual([
      ["/themes/a", 219, [293, 148, 219]],
      ["/", 10, [10]],
    ]);
    expect(rows[0]).toMatchObject({ paint: 2000, shift: 0.012, score: 95 });
  });

  it("are read from the reports Lighthouse CI leaves, under the names it gives them", () => {
    const left = ["lhr-1734900000000-123456.json", "lhr-1734900000000.json", "lhr-1734900000000-123456.html", "assertion-results.json", "links.json"];
    expect(left.filter(isReport)).toEqual(left.slice(0, 2));
  });

  it("take the middle of an even count", () => {
    expect(figures([report("/", 100), report("/", 200)])[0].blocking).toBe(150);
  });
});
