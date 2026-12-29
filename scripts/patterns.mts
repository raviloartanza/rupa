// Writes, before every build, what a prompt needs of each theme to /patterns/<slug>.json, and
// the files it has downloaded to public/files/<slug>/, at their addresses. Those are added to
// and never changed or removed: an address a prompt once gave stays good (PRD, FR-25). The
// ones of a theme are committed, so that a later release still serves them.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { buildPattern, filesOf } from "../src/pattern/build.ts";
import { allThemes } from "../src/themes/index.ts";

// Cleared first: a theme that is gone leaves no pattern behind.
rmSync("public/patterns", { recursive: true, force: true });
mkdirSync("public/patterns", { recursive: true });
for (const theme of allThemes) {
  const folder = `public/files/${theme.slug}`;
  mkdirSync(folder, { recursive: true });
  for (const { file, data } of filesOf(theme)) if (!existsSync(`${folder}/${file.at}`)) writeFileSync(`${folder}/${file.at}`, data);
  writeFileSync(`public/patterns/${theme.slug}.json`, JSON.stringify(await buildPattern(theme)));
}
