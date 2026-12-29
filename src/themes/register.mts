// Writes the lists of themes from the folders beside this file, and each theme's routes: its
// page in the shell and in a frame, the same for its dashboard and its docs where it has them,
// and the frame of its application screen. So a theme is added by its folder alone (with
// content/themes/<slug>.md) and two themes are never added to the same file. npm runs it after an install and before everything that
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
  "pages.gen.ts": `import { pagesOf, type Page } from "../engine/pages";

export const found: Record<string, Page[]> = {
${lines(themes, ({ slug, dashboard, guide }) => `  "${slug}": pagesOf(${JSON.stringify({ dashboard: Boolean(dashboard), docs: Boolean(guide) })}),`)}
};
`,
  "modules.gen.ts": `import type { ThemeModules } from "./modules";

export const found: Record<string, ThemeModules> = {
${lines(themes, ({ slug, from, scene, dashboard }) => `  "${slug}": { motion: () => import("${from}/motion.js")${scene ? `, scene: () => import("${from}/scene.js")` : ""}${dashboard ? `, pages: { landing: () => import("${from}/page").then((m) => m.Page), dashboard: () => import("${from}/dashboard").then((m) => m.Dashboard) }` : ""} },`)}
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

/** A theme's pages beyond its landing page, each with the module it is made of, where it has one. */
const PAGES = [
  { page: "dashboard", has: (theme: Listed) => theme.dashboard },
  { page: "docs", has: (theme: Listed) => theme.guide },
] as const;

/**
 * The frame of a page of a theme: its page drawn at build, its guide beside it, and the names of
 * what it holds beside. `entry` is the page in view at first; a dashboard is drawn for its own
 * entry alone, and else the landing page is.
 */
const frameRoute = (slug: string, to: string, theme: Listed, entry: "landing" | "dashboard" | "docs") => {
  const [file, part] = entry === "dashboard" ? ["dashboard", "Dashboard"] : ["page", "Page"];
  return `${ROUTE}
import "${to}/fonts";
import { ${part} } from "${to}/${file}";
${theme.guide ? `import { specimens } from "${to}/specimens";\n` : ""}import { FramePage, frameMetadata } from "@/frame/frame-page";

export const metadata = frameMetadata("${slug}");

export default function Route() {
  return <FramePage slug="${slug}"${entry === "landing" ? "" : ` entry="${entry}"`} Page={${part}}${theme.guide ? " specimens={specimens}" : ""}${theme.dashboard ? " dashboard" : ""} />;
}
`;
};

/** The shell's side: a layout that holds the theme's page and its dock, which stays as its
    pages change beneath it, and a route of each page, which only names it. */
const shellLayout = (slug: string, to: string, theme: Listed) => `${ROUTE}
import type { ReactNode } from "react";
import "${to}/fonts";
import { ThemeRoute } from "@/shell/theme-page/route";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ThemeRoute slug="${slug}"${theme.guide ? " guide" : ""}${theme.dashboard ? " dashboard" : ""}>
      {children}
    </ThemeRoute>
  );
}
`;
const shellPage = (slug: string, page?: string) => `${ROUTE}
import { themeMetadata } from "@/shell/theme-page/route";

export const metadata = themeMetadata("${slug}"${page ? `, "${page}"` : ""});

export default function Route() {
  return null;
}
`;

/** The application screen a theme may have, which nothing links to and whose pictures are taken of it. */
const SCREEN = (slug: string, to: string) => `${ROUTE}
import "${to}/fonts";
import { Screen } from "${to}/screen";
import { FramePage, frameMetadata } from "@/frame/frame-page";

export const metadata = frameMetadata("${slug}");

export default function Route() {
  return <FramePage slug="${slug}" Page={Screen} />;
}
`;

const FRAMES = "src/app/frame/(themes)";
const SHELL = "src/app/(shell)/themes/(each)";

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

  const route = (folder: string, theme: Listed, sub: string, text?: (to: string) => string) => {
    const path = `${folder}/${theme.slug}${sub && `/${sub}`}`;
    const directory = new URL(`${path}/`, root);
    const to = posix.relative(path, posix.join("src/themes", theme.from));
    if (!text) return rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory, { recursive: true });
    put(new URL(sub === "" && folder === SHELL ? "layout.tsx" : "page.tsx", directory), text(to));
  };
  for (const folder of [FRAMES, SHELL]) {
    const routes = new URL(`${folder}/`, root);
    for (const name of names(routes)) if (!listed.some(({ slug }) => slug === name)) rmSync(new URL(name, routes), { recursive: true, force: true });
  }
  for (const theme of listed) {
    const { slug } = theme;
    route(FRAMES, theme, "", (to) => frameRoute(slug, to, theme, "landing"));
    route(FRAMES, theme, "screen", theme.screen ? (to) => SCREEN(slug, to) : undefined);
    route(SHELL, theme, "", (to) => shellLayout(slug, to, theme));
    put(new URL(`${SHELL}/${slug}/page.tsx`, root), shellPage(slug));
    for (const { page, has } of PAGES) {
      route(FRAMES, theme, page, has(theme) ? (to) => frameRoute(slug, to, theme, page) : undefined);
      route(SHELL, theme, page, has(theme) ? () => shellPage(slug, page) : undefined);
    }
  }
}

if (import.meta.main) register();
