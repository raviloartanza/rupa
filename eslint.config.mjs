import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Output of the test runs.
    "test-results/**",
    "playwright-report/**",
    ".lighthouseci/**",
    "coverage/**",
    // The themes' files as a prompt names them: copies of sources that are checked where they stand.
    "public/files/**",
    // A second Engineer's worktree is checked from inside it.
    ".worktrees/**",
  ]),
]);

export default eslintConfig;
