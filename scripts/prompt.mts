// Prints the whole prompt of a theme's default cut: npm run --silent prompt -- <slug>
import { prompt } from "../src/engine/prompt.ts";
import { resolve } from "../src/engine/resolve.ts";
import { defaultSettings } from "../src/engine/settings.ts";
import { buildPattern } from "../src/pattern/build.ts";
import { themeBySlug, themes } from "../src/themes/index.ts";

const theme = themeBySlug(process.argv[2] ?? "");
if (!theme) {
  console.error(`Name a theme: ${themes.map(({ slug }) => slug).join(", ")}`);
  process.exit(1);
}
process.stdout.write(prompt(await buildPattern(theme), resolve(theme, defaultSettings(theme))));
