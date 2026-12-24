// One Lighthouse preset a run, named by LH_PRESET (package.json, test:perf), over the
// gallery and every theme's page, or the share of them LH_SHARD names, as CI asks; LH_ONLY
// names one page alone, as for the gallery of 100 themes.
/* eslint-disable @typescript-eslint/no-require-imports -- Lighthouse CI reads CommonJS */
const { chromium } = require("@playwright/test");
const { pagesOf, shardOf } = require("../../scripts/perf-pages.mts");

// What the build made, which is every page there is: it is built before it is measured.
const pages = process.env.LH_ONLY ? [process.env.LH_ONLY] : shardOf(pagesOf(require("../../.next/prerender-manifest.json")), process.env.LH_SHARD);

const origin = "http://127.0.0.1:3100";
const median = (level) => ["error", { ...level, aggregationMethod: "median" }];

module.exports = {
  ci: {
    collect: {
      url: pages.map((path) => origin + path),
      numberOfRuns: 3,
      startServerCommand: "node scripts/serve.mts",
      startServerReadyPattern: "Ready",
      // The browser the end-to-end tests use, so CI and this machine measure with the same one.
      chromePath: chromium.executablePath(),
      settings: {
        // Without a preset Lighthouse measures as a phone.
        ...(process.env.LH_PRESET === "desktop" && { preset: "desktop" }),
        onlyCategories: ["performance"],
        // The CI runner grants no sandbox to a downloaded browser; it opens only our own pages.
        chromeFlags: "--headless=new --no-sandbox",
      },
    },
    assert: {
      assertions: {
        "categories:performance": median({ minScore: 0.9 }),
        "largest-contentful-paint": median({ maxNumericValue: 2500 }),
        "cumulative-layout-shift": median({ maxNumericValue: 0.1 }),
        "total-blocking-time": median({ maxNumericValue: 200 }),
      },
    },
  },
};
