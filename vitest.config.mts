import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Unit tests sit beside their code; tests/ holds the browser tests.
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mts"],
  },
});
