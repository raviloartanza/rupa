import { defineConfig, devices } from "@playwright/test";

const origin = "http://127.0.0.1:3100";
const chrome = devices["Desktop Chrome"];
// `isMobile` with `hasTouch` gives a coarse pointer that cannot hover, as a real tablet and phone do.
const touch = { ...chrome, hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: "tests/e2e",
  // Every test has a page of its own, so CI shares them out over its jobs one by one.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: origin },
  projects: [
    { name: "laptop", use: { ...chrome, viewport: { width: 1440, height: 900 } } },
    { name: "tablet", use: { ...touch, viewport: { width: 820, height: 1180 } } },
    { name: "phone", use: { ...touch, viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: "node scripts/serve.mts",
    url: origin,
    reuseExistingServer: false,
  },
});
