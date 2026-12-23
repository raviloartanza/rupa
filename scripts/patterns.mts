// Writes what a prompt needs of each theme to /patterns/<slug>.json, before every build.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { buildPattern } from "../src/pattern/build.ts";
import { allThemes } from "../src/themes/index.ts";

// Cleared first: a theme that is gone leaves no pattern behind.
rmSync("public/patterns", { recursive: true, force: true });
mkdirSync("public/patterns", { recursive: true });
for (const theme of allThemes) writeFileSync(`public/patterns/${theme.slug}.json`, JSON.stringify(await buildPattern(theme)));
