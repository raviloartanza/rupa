// Prints the whole prompt of a theme's default look: npm run --silent prompt -- <slug>
// The fixture's too, with RUPA_FIXTURE=1.
import { defaultLook } from "../src/engine/look.ts";
import { prompt } from "../src/engine/prompt.ts";
import { resolve } from "../src/engine/resolve.ts";
import { buildPattern } from "../src/pattern/build.ts";
import { allThemes, themeBySlug } from "../src/themes/index.ts";

const theme = themeBySlug(process.argv[2] ?? "");
if (!theme) {
  console.error(`Name a theme: ${allThemes.map(({ slug }) => slug).join(", ") || "there is none yet"}`);
  process.exit(1);
}
process.stdout.write(prompt(await buildPattern(theme), resolve(theme, defaultLook(theme))));
