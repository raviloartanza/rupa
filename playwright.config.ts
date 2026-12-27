import { defineConfig, devices } from "@playwright/test";

const origin = "http://127.0.0.1:3100";
const chrome = devices["Desktop Chrome"];
// `isMobile` with `hasTouch` gives a coarse pointer that cannot hover, as a real tablet and phone do.
const touch = { ...chrome, hasTouch: true, isMobile: true };
const laptop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

// Firefox and WebKit run the journey that matters and the walk through every guide, at the three
// sizes (PRD, NFR-07), in CI, which has them: this machine has Chromium only. They draw without a
// graphics card there, and slowly, and a trace is all there is to read of a failure.
const safari = devices["Desktop Safari"];
const firefox = devices["Desktop Firefox"];
const tablet = { width: 820, height: 1180 };
const others = process.env.CI
  ? [
      { name: "firefox", use: { ...firefox, viewport: laptop } },
      // Firefox has no `isMobile` in a test: the size and the touch are what a page asks of.
      { name: "firefox-tablet", use: { ...firefox, viewport: tablet, hasTouch: true } },
      { name: "firefox-phone", use: { ...firefox, viewport: phone, hasTouch: true } },
      { name: "webkit", use: { ...safari, viewport: laptop } },
      { name: "webkit-tablet", use: { ...safari, viewport: tablet, hasTouch: true, isMobile: true } },
      { name: "webkit-phone", use: { ...safari, viewport: phone, hasTouch: true, isMobile: true } },
    ].map(({ name, use }) => ({
      name,
      // Playwright's WebKit on Linux, drawing without a graphics card, may move a page by an earlier
      // scroll's distance a second time, a moment later and with no scroll of the page's own. A
      // fault of the page's own fails every time. Safari on iOS itself is held to it once (tests/ios).
      retries: name.startsWith("webkit") ? 2 : 0,
      testMatch: ["browsers.spec.ts", "guide-walk.spec.ts"],
      expect: { timeout: 12_000 },
      use: { ...use, trace: "retain-on-failure" as const },
    }))
  : [];

export default defineConfig({
  testDir: "tests/e2e",
  // Every test has a page of its own, so CI shares them out over its jobs one by one.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: origin },
  projects: [
    { name: "laptop", use: { ...chrome, viewport: laptop } },
    { name: "tablet", use: { ...touch, viewport: tablet } },
    { name: "phone", use: { ...touch, viewport: phone } },
    ...others,
  ],
  webServer: {
    command: "node scripts/serve.mts",
    url: origin,
    reuseExistingServer: false,
  },
});
