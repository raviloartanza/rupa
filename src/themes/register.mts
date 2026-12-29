// Writes the lists of themes from the folders beside this file, and each theme's two routes (and
// the frames of its application screen and its dashboard, where it has them), so that a theme is added by its folder alone (with content/themes/<slug>.md) and two themes
// are never added to the same file. npm runs it after an install and before everything that
// reads what it writes. What it writes is not committed.
//
// With RUPA_FIXTURE=1 the fixture theme (tests/fixtures/theme) is listed too, with fifteen
// samples of it under other names (tests/fixtures/samples), and their files and previews are
// put where a theme's are served from: the tests then have a full gallery and theme pages to
// drive. RUPA_SAMPLES=<n> lists fewer of them, or up to 100, the fifteen shown again under
// slugs of their own. No other build holds any.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { many, MOST } from "../../tests/fixtures/samples/many.mts";

const project = new URL("../../", import.meta.url);

const FIXTURE = { slug: "fixture", folder: "tests/fixtures/theme", from: "../../tests/fixtures/theme" };
const SAMPLES = "tests/fixtures/samples";

type Sample = { slug: string; name: string };

/** The samples as written, or as many of them as asked, each shown again past their number:
    its slug, and the slug its pictures are under. */
function samplesOf(root: URL, asked?: number) {
  const list = new URL(`${SAMPLES}/samples.json`, root);
  const written = existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as Sample[]) : [];
  const shown = asked === undefined ? written : many(written, asked);
  return shown.map(({ slug }, i) => ({ slug, of: written[i % written.length].slug }));
}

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

/** `sample` where the theme's data is one of the samples', and its parts are the fixture's. */
type Listed = { slug: string; from: string; scene: boolean; guide: boolean; screen: boolean; dashboard: boolean; sample?: boolean };

const lines = (themes: Listed[], line: (theme: Listed, at: number) => string) => themes.map(line).join("\n");

function listOf(themes: Listed[]) {
  const whole = themes.filter((theme) => !theme.sample);
  const samples = themes.length - whole.length;
  return `import type { Theme } from "../engine/types";
${lines(whole, ({ from }, at) => `import { theme as theme${at} } from "${from}/theme";`)}${samples ? `\nimport { samples } from "../../${SAMPLES}/samples";` : ""}

export const found: Theme[] = [${[...whole.map((_, at) => `theme${at}`), ...(samples ? [`...samples.slice(0, ${samples})`] : [])].join(", ")}];
`;
}

/** The lists, each as the text of its file: index.ts and modules.ts read them. */
const lists = (themes: Listed[], recorded: ReturnType<typeof previews>): Record<string, string> => ({
  "list.gen.ts": listOf(themes),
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
const ROUTES: { folder: string; text: (slug: string, to: string, theme: Listed) => string }[] = [
  {
    folder: "src/app/frame/(themes)",
    text: (slug, to, { guide }) => `${ROUTE}
import "${to}/fonts";
import { Page } from "${to}/page";
${guide ? `import { specimens } from "${to}/specimens";\n` : ""}import { FramePage, frameMetadata } from "@/frame/frame-page";

export const metadata = frameMetadata("${slug}");

export default function Route() {
  return <FramePage slug="${slug}" Page={Page}${guide ? " specimens={specimens}" : ""} />;
}
`,
  },
  {
    folder: "src/app/(shell)/themes/(each)",
    text: (slug, to, { guide }) => `${ROUTE}
import "${to}/fonts";
import { ThemeRoute, themeMetadata } from "@/shell/theme-page/route";

export const metadata = themeMetadata("${slug}");

export default function Route() {
  return <ThemeRoute slug="${slug}"${guide ? " guide" : ""} />;
}
`,
  },
];

/** The frames a theme may have beside its page's: its application screen, which nothing links to
    and whose pictures are taken of it, and its dashboard. */
const EXTRAS = [
  ["screen", "Screen"],
  ["dashboard", "Dashboard"],
] as const;

const EXTRA = (slug: string, to: string, file: string, part: string) => `${ROUTE}
import "${to}/fonts";
import { ${part} } from "${to}/${file}";
import { FramePage, frameMetadata } from "@/frame/frame-page";

export const metadata = frameMetadata("${slug}");

export default function Route() {
  return <FramePage slug="${slug}" Page={${part}} />;
}
`;

/** Left alone when nothing changed, so that a watching server does not build again. */
function put(file: URL, text: string) {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
}

export function register(root: URL = project, fixture = process.env.RUPA_FIXTURE === "1", asked = process.env.RUPA_SAMPLES ? Number(process.env.RUPA_SAMPLES) : undefined) {
  const home = new URL("src/themes/", root);
  const has = (folder: URL, file: string) => existsSync(new URL(file, folder));
  const listed: Listed[] = folders(home).map((slug) => ({ slug, from: `./${slug}`, scene: has(home, `${slug}/scene.js`), guide: has(home, `${slug}/specimens.tsx`), screen: has(home, `${slug}/screen.tsx`), dashboard: has(home, `${slug}/dashboard.tsx`) }));
  const own = new URL(`${FIXTURE.folder}/`, root);
  const sampled = fixture ? samplesOf(root, asked) : [];
  const samples = sampled.map(({ slug }) => slug);
  if (fixture) {
    const [scene, guide, screen, dashboard] = ["scene.js", "specimens.tsx", "screen.tsx", "dashboard.tsx"].map((file) => has(own, file));
    listed.push({ slug: FIXTURE.slug, from: FIXTURE.from, scene, guide, screen, dashboard });
    listed.push(...samples.map((slug) => ({ slug, from: FIXTURE.from, scene, guide, screen, dashboard, sample: true })));
  }

  // The fixture's files and previews, and the samples', put where they are served from, or
  // taken away.
  const served = new URL("public/previews/", root);
  const serve = (folder: URL, slug: string, under = slug) => {
    for (const name of names(folder)) {
      if (name.match(PREVIEW)?.[1] !== slug) continue;
      mkdirSync(served, { recursive: true });
      cpSync(new URL(name, folder), new URL(`${under}${name.slice(slug.length)}`, served));
    }
  };
  const theirs = [FIXTURE.slug, ...samplesOf(root, MOST).map(({ slug }) => slug)];
  // Their files are taken away only where no build asked for them: the build writes its code
  // files beside these, and registering again, as a test run does, must leave them.
  if (!fixture) for (const slug of theirs) rmSync(new URL(`public/files/${slug}`, root), { recursive: true, force: true });
  for (const name of names(served)) if (theirs.includes(name.match(PREVIEW)?.[1] ?? "")) rmSync(new URL(name, served));
  if (fixture) {
    const files = new URL("files/", own);
    if (existsSync(files)) for (const slug of [FIXTURE.slug, ...samples]) cpSync(files, new URL(`public/files/${slug}/`, root), { recursive: true });
    serve(new URL("previews/", own), FIXTURE.slug);
    for (const { slug, of } of sampled) serve(new URL(`${SAMPLES}/previews/`, root), of, slug);
  }

  for (const [name, text] of Object.entries(lists(listed, previews(served)))) put(new URL(name, home), text);

  for (const { folder, text } of ROUTES) {
    const routes = new URL(`${folder}/`, root);
    for (const name of names(routes)) if (!listed.some(({ slug }) => slug === name)) rmSync(new URL(name, routes), { recursive: true, force: true });
    for (const theme of listed) {
      const route = `${folder}/${theme.slug}`;
      mkdirSync(new URL(`${theme.slug}/`, routes), { recursive: true });
      put(new URL(`${theme.slug}/page.tsx`, routes), text(theme.slug, posix.relative(route, posix.join("src/themes", theme.from)), theme));
    }
  }

  for (const theme of listed)
    for (const [file, part] of EXTRAS) {
      const route = `${ROUTES[0].folder}/${theme.slug}/${file}`;
      const folder = new URL(`${route}/`, root);
      if (!theme[file]) rmSync(folder, { recursive: true, force: true });
      else {
        mkdirSync(folder, { recursive: true });
        put(new URL("page.tsx", folder), EXTRA(theme.slug, posix.relative(route, posix.join("src/themes", theme.from)), file, part));
      }
    }
}

if (import.meta.main) register();
