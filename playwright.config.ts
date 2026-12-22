import { defineConfig, devices } from "@playwright/test";

const origin = "http://127.0.0.1:3100";
const chrome = devices["Desktop Chrome"];
// `isMobile` with `hasTouch` gives a coarse pointer that cannot hover, as a real tablet and phone do.
const touch = { ...chrome, hasTouch: true, isMobile: true };
const laptop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

// Firefox and WebKit run the journey that matters (PRD, NFR-07), in CI, which has them:
// this machine has Chromium only. They draw without a graphics card there, and slowly, and
// a trace is all there is to read of a failure.
const safari = devices["Desktop Safari"];
const others = process.env.CI
  ? [
      { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: laptop } },
      { name: "webkit", use: { ...safari, viewport: laptop } },
      { name: "webkit-phone", use: { ...safari, viewport: phone, hasTouch: true, isMobile: true } },
    ].map(({ name, use }) => ({
      name,
      testMatch: "browsers.spec.ts",
      // The whole way through a room drawn that way takes more than the usual half minute.
      timeout: 60_000,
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
    { name: "tablet", use: { ...touch, viewport: { width: 820, height: 1180 } } },
    { name: "phone", use: { ...touch, viewport: phone } },
    ...others,
  ],
  webServer: {
    command: "node scripts/serve.mts",
    url: origin,
    reuseExistingServer: false,
  },
});
