// Writes what a prompt needs of each theme to /patterns/<slug>.json, before every build.
import { mkdirSync, writeFileSync } from "node:fs";
import { buildPattern } from "../src/pattern/build.ts";
import { themes } from "../src/themes/index.ts";

mkdirSync("public/patterns", { recursive: true });
for (const theme of themes) writeFileSync(`public/patterns/${theme.slug}.json`, JSON.stringify(await buildPattern(theme)));
