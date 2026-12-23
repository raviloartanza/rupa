// Writes the lists of themes from the folders beside this file, and each theme's two routes,
// so that a theme is added by its folder alone (with content/themes/<slug>.md) and two themes
// are never added to the same file. npm runs it after an install and before everything that
// reads what it writes. What it writes is not committed.
//
// With RUPA_FIXTURE=1 the fixture theme (tests/fixtures/theme) is listed too, and its files
// and previews are put where a theme's are served from, so that the tests have a theme page
// to drive. No other build holds it.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { posix } from "node:path";

const project = new URL("../../", import.meta.url);

const FIXTURE = { slug: "fixture", folder: "tests/fixtures/theme", from: "../../tests/fixtures/theme" };

/** The folders that hold a theme, by name. */
const folders = (root: URL) =>
  existsSync(root)
    ? readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/theme.ts`, root)))
        .map((entry) => entry.name)
        .sort()
    : [];

const names = (root: URL) => (existsSync(root) ? readdirSync(root).sort() : []);

/** `<slug>-<view>.<hash>.<mp4|avif>`, as the recorder names them. */
const PREVIEW = /^(.+)-(desktop|mobile)\.[0-9a-f]{8}\.(mp4|avif)$/;

function previews(folder: URL) {
  const found: Record<string, Record<string, Record<string, string>>> = {};
  for (const name of names(folder)) {
    const [, slug, view, kind] = name.match(PREVIEW) ?? [];
    if (slug) ((found[slug] ??= {})[view] ??= {})[kind === "mp4" ? "video" : "still"] = `/previews/${name}`;
  }
  // The same order however the files came: video, then still.
  return Object.fromEntries(
    Object.entries(found).map(([slug, views]) => [
      slug,
      Object.fromEntries(Object.entries(views).map(([view, { video, still }]) => [view, { video, still }])),
    ]),
  );
}

type Listed = { slug: string; from: string; scene: boolean };

const lines = (themes: Listed[], line: (theme: Listed, at: number) => string) => themes.map(line).join("\n");

/** The lists, each as the text of its file: index.ts, views.ts, and modules.ts read them. */
const lists = (themes: Listed[], recorded: ReturnType<typeof previews>): Record<string, string> => ({
  "list.gen.ts": `import type { Theme } from "../engine/types";
${lines(themes, ({ from }, at) => `import { theme as theme${at} } from "${from}/theme";`)}

export const found: Theme[] = [${themes.map((_, at) => `theme${at}`).join(", ")}];
`,
  "modules.gen.ts": `import type { ThemeModules } from "./modules";

export const found: Record<string, ThemeModules> = {
${lines(themes, ({ slug, from, scene }) => `  "${slug}": { motion: () => import("${from}/motion.js")${scene ? `, scene: () => import("${from}/scene.js")` : ""} },`)}
};
`,
  "previews.gen.ts": `import type { Previews } from "./index";

export const found: Record<string, Previews> = {
${Object.entries(recorded)
  .map(([slug, views]) => `  "${slug}": ${JSON.stringify(views)},`)
  .join("\n")}
};
`,
});

const ROUTE = "// Written by src/themes/register.mts: a route of this theme's own, so that the page loads its typefaces alone.";

/**
 * Each theme's two routes, each with its frame's and its page's own imports: a stylesheet
 * reaches only the routes that import it (PRD, NFR-01).
 */
const ROUTES: { folder: string; text: (slug: string, to: string) => string }[] = [
  {
    folder: "src/app/frame/(themes)",
    text: (slug, to) => `${ROUTE}
import "${to}/fonts";
import { Page } from "${to}/page";
import { FramePage, frameMetadata } from "@/frame/frame-page";

export const metadata = frameMetadata("${slug}");

export default function Route() {
  return <FramePage slug="${slug}" Page={Page} />;
}
`,
  },
  {
    folder: "src/app/(shell)/themes/(each)",
    text: (slug, to) => `${ROUTE}
import "${to}/fonts";
import { ThemeRoute, themeMetadata } from "@/shell/theme-page/route";

export const metadata = themeMetadata("${slug}");

export default function Route() {
  return <ThemeRoute slug="${slug}" />;
}
`,
  },
];

/** Left alone when nothing changed, so that a watching server does not build again. */
function put(file: URL, text: string) {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
}

export function register(root: URL = project, fixture = process.env.RUPA_FIXTURE === "1") {
  const home = new URL("src/themes/", root);
  const listed: Listed[] = folders(home).map((slug) => ({ slug, from: `./${slug}`, scene: existsSync(new URL(`${slug}/scene.js`, home)) }));
  const own = new URL(`${FIXTURE.folder}/`, root);
  if (fixture) listed.push({ slug: FIXTURE.slug, from: FIXTURE.from, scene: existsSync(new URL("scene.js", own)) });

  // The fixture's files and previews, put where they are served from, or taken away.
  const served = new URL("public/previews/", root);
  rmSync(new URL(`public/files/${FIXTURE.slug}`, root), { recursive: true, force: true });
  for (const name of names(served)) if (name.startsWith(`${FIXTURE.slug}-`)) rmSync(new URL(name, served));
  if (fixture) {
    const files = new URL("files/", own);
    if (existsSync(files)) cpSync(files, new URL(`public/files/${FIXTURE.slug}/`, root), { recursive: true });
    for (const name of names(new URL("previews/", own))) {
      mkdirSync(served, { recursive: true });
      cpSync(new URL(`previews/${name}`, own), new URL(name, served));
    }
  }

  for (const [name, text] of Object.entries(lists(listed, previews(served)))) put(new URL(name, home), text);

  for (const { folder, text } of ROUTES) {
    const routes = new URL(`${folder}/`, root);
    for (const name of names(routes)) if (!listed.some(({ slug }) => slug === name)) rmSync(new URL(name, routes), { recursive: true, force: true });
    for (const { slug, from } of listed) {
      const route = `${folder}/${slug}`;
      mkdirSync(new URL(`${slug}/`, routes), { recursive: true });
      put(new URL(`${slug}/page.tsx`, routes), text(slug, posix.relative(route, posix.join("src/themes", from))));
    }
  }
}

if (import.meta.main) register();
