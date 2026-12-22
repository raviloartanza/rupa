// Writes the lists of themes from the folders beside this file, so that a theme is added by
// its folder alone (with content/themes/<slug>.md) and two themes are never added to the
// same file. npm runs it after an install and before everything that reads the lists. What
// it writes is not committed.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const here = new URL("./", import.meta.url);

/** The folders that hold a theme, by name. */
export const folders = (root: URL = here) =>
  readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/theme.ts`, root)))
    .map((entry) => entry.name)
    .sort();

const lines = (slugs: string[], line: (slug: string, at: number) => string) => slugs.map(line).join("\n");

/** The three lists, each as the text of its file: index.ts, views.ts, and modules.ts read them. */
const lists = (slugs: string[]): Record<string, string> => ({
  "list.gen.ts": `${lines(slugs, (slug, at) => `import { theme as theme${at} } from "./${slug}/theme";`)}

export const found = [${slugs.map((_, at) => `theme${at}`).join(", ")}];
`,
  "views.gen.ts": `${lines(
    slugs,
    (slug, at) => `import "./${slug}/fonts";
import { Landing as Landing${at} } from "./${slug}/landing";
import { slots as slots${at} } from "./${slug}/slots";`,
  )}

export const found = {
${lines(slugs, (slug, at) => `  "${slug}": { Landing: Landing${at}, slots: slots${at} },`)}
};
`,
  "modules.gen.ts": `export const found = {
${lines(slugs, (slug) => `  "${slug}": { motion: () => import("./${slug}/motion.js"), object: () => import("./${slug}/object.js") },`)}
};
`,
});

export function register(root: URL = here) {
  for (const [name, text] of Object.entries(lists(folders(root)))) {
    const file = new URL(name, root);
    // Left alone when nothing changed, so that a watching server does not build again.
    if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
  }
}

if (import.meta.main) register();
