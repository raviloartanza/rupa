// Takes the pictures of a theme's prompt from the built application (docs/ARCHITECTURE.md, A theme):
// npm run pictures -- <slug>, with a palette's id after it for that palette alone
// Build first. For each palette: the first screen on a laptop and on a phone, every component on
// one sheet, and the application screen. Each is named by what it holds and written to
// public/files/<slug>/; the list of them to src/themes/<slug>/pictures.json, which the next build
// reads. Nothing already there is removed: what an address gave, it gives. Without a graphics card
// a rich scene takes minutes a picture.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "@playwright/test";
import { PART_TITLES, PARTS, type Part, type PromptFile } from "../src/engine/types.ts";
import { promptFile } from "../src/pattern/files.ts";
import { homeOf } from "../src/themes/home.ts";
import { allThemes, themeBySlug } from "../src/themes/index.ts";
import { hold, serve } from "./record.mts";

const LAPTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
/** The sheet of components: four columns of this width, and the room between them. */
const COLUMN = 480;
const GAP = 24;

const [slug = "", only] = process.argv.slice(2);
const theme = themeBySlug(slug);
if (!theme) {
  console.error(`Name a theme: ${allThemes.map((one) => one.slug).join(", ")}`);
  process.exit(1);
}
if (!existsSync(".next/standalone/server.js")) {
  console.error("Run `npm run build` first: the pictures are taken from the built application.");
  process.exit(1);
}

const home = homeOf(slug);
const list = `${home.code}/pictures.json`;
const kept = existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as Record<string, PromptFile[]>) : {};
mkdirSync(home.files, { recursive: true });

/** A page of the built theme: held still, at rest, and told it has a graphics card where its scene is to draw. */
async function open(browser: Browser, address: string, size: typeof LAPTOP, { held }: { held: boolean }) {
  const touch = size.width < 1024;
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
  if (held) await context.addInitScript(hold);
  const page = await context.newPage();
  page.setDefaultTimeout(900_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(address);
  await page.locator("html[data-ready]").waitFor({ state: "attached" });
  return { page, context, errors };
}

/** The first screen of a page, once its scene, where it has one, has drawn its resting frame. */
async function screen(browser: Browser, address: string, size: typeof LAPTOP) {
  const { page, context, errors } = await open(browser, address, size, { held: true });
  if (await page.locator("[data-scene]").count()) await page.locator("[data-scene] canvas").first().waitFor({ state: "attached" });
  await page.evaluate(() => window.rupaClock!.seek(2));
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.rupaClock!.seek(2));
  const picture = await page.screenshot({ type: "jpeg", quality: 85 });
  if (errors.length) throw new Error(errors.join("\n"));
  await context.close();
  return picture;
}

/** One component as the guide shows it, with what it shows when it is pointed at or opened. */
async function part(page: Page, name: Part) {
  const marked = page.locator(`#guide [data-part="${name}"]`).first();
  // Where its example is a few of one kind, as two fields or two ticks, all of them are shown.
  const several = await marked.evaluate((element) => element.parentElement!.children.length > 1 && [...element.parentElement!.children].every((one) => one.tagName === element.tagName));
  const found = several ? marked.locator("xpath=..") : marked;
  await found.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  // Opened where its example is shut: a press would shut one that stands open.
  if (name === "menu") await found.evaluate((element) => void ((element.closest("details") ?? element.querySelector("details"))!.open = true));
  // The tip shows for what it describes, which may be a word of the example.
  if (name === "tooltip") await found.locator("[aria-describedby]").first().hover();
  // A dialog that is shut has no size: its button, beside it, raises it.
  const shut = await found.evaluate((element) => element.getBoundingClientRect().width === 0);
  if (shut) await found.locator("xpath=..").locator("button").first().click();
  await page.waitForTimeout(600);
  const clip = await (shut ? page.locator("dialog[open]").first() : found).evaluate((element, pad) => {
    // The part and all it shows: a menu's list and a tip's words reach outside its own box.
    const boxes = [element, ...element.querySelectorAll("*")]
      .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      .map((one) => one.getBoundingClientRect())
      .filter((box) => box.width > 1 && box.height > 1);
    const left = Math.max(0, Math.min(...boxes.map((box) => box.left)) - pad);
    const top = Math.max(0, Math.min(...boxes.map((box) => box.top)) - pad);
    return {
      x: left,
      y: top,
      width: Math.min(innerWidth, Math.max(...boxes.map((box) => box.right)) + pad) - left,
      height: Math.min(innerHeight, Math.max(...boxes.map((box) => box.bottom)) + pad) - top,
    };
    // Around a dialog lies the page it dims: none of that is taken.
  }, shut ? 0 : 12);
  const picture = await page.screenshot({ clip });
  if (shut) await page.keyboard.press("Escape");
  return { name, picture, width: clip.width };
}

/** Every component on one sheet, on the look's own ground. */
async function sheet(browser: Browser, address: string) {
  // A scene that lies under the whole page, the guide too, is part of what the components look
  // like; one that stands in the first screen alone is left out, and takes no time.
  let shown = await open(browser, address, LAPTOP, { held: false });
  const under = await shown.page.evaluate(() => (document.querySelector("[data-page]:not([hidden]) [data-scene]")?.getBoundingClientRect().height ?? 0) > document.documentElement.scrollHeight / 2);
  if (under) {
    await shown.context.close();
    shown = await open(browser, address, LAPTOP, { held: false });
    await shown.context.addInitScript(hold);
    await shown.context.addInitScript(() => (window.rupaHeld = false));
    await shown.page.reload();
    await shown.page.locator("[data-page]:not([hidden]) [data-scene] canvas").first().waitFor({ state: "attached" });
    await shown.page.locator("html[data-ready]").waitFor({ state: "attached" });
  }
  const { page, context, errors } = shown;
  // All of the guide is laid out at once: a part of it that is laid out as it comes into sight
  // moves what was scrolled to.
  await page.addStyleTag({ content: "* { content-visibility: visible !important }" });
  // What stays on the window while it scrolls would lie over the parts. Not an example that
  // stays where it is, as a bar does, nor what holds one, as a guide's stage may.
  await page.evaluate(() => {
    for (const one of document.querySelectorAll<HTMLElement>("body *")) if (["fixed", "sticky"].includes(getComputedStyle(one).position) && !one.matches("dialog, [data-scene], [data-scene] *, #guide [data-part], #guide [data-part] *") && !one.querySelector("#guide [data-part]")) one.style.visibility = "hidden";
  });
  const ground = await page.evaluate(() => [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).color]);
  const parts = [];
  for (const name of PARTS)
    parts.push(
      await part(page, name).catch((error: Error) => {
        throw new Error(`${name}: ${error.message}`);
      }),
    );
  if (errors.length) throw new Error(errors.join("\n"));
  await context.close();

  const width = 4 * COLUMN + 5 * GAP;
  const board = await browser.newPage({ viewport: { width, height: LAPTOP.height } });
  await board.setContent(`<!doctype html><body style="margin:0;padding:${GAP}px;background:${ground[0]};color:${ground[1]};font:15px/2 system-ui;columns:4 ${COLUMN}px;column-gap:${GAP}px">${parts
    .map(({ name, picture, width }) => `<figure style="margin:0 0 ${GAP}px;break-inside:avoid">${PART_TITLES[name]}<img style="display:block;width:${Math.min(width, COLUMN)}px" src="data:image/png;base64,${picture.toString("base64")}"></figure>`)
    .join("")}`);
  const picture = await board.screenshot({ type: "jpeg", quality: 85, fullPage: true });
  await board.close();
  return picture;
}

type Take = (browser: Browser, address: string) => Promise<Buffer>;
/** A picture: its name, the address after `/frame/<slug>` it is taken at, what takes it, and what a
    prompt says it holds. */
type Picture = [name: string, page: string, take: Take, use: string];
const at = (name: string, page: string, size: typeof LAPTOP, use: string): Picture => [name, page, (browser, address) => screen(browser, address, size), use];
/** The pictures of a palette. A theme with a dashboard shows it on both devices; one without, its
    application screen. */
const PICTURES: Picture[] = [
  at("picture-laptop.jpg", "", LAPTOP, "the first screen, 1440 by 900"),
  at("picture-phone.jpg", "", PHONE, "the first screen, 390 by 844"),
  ["picture-components.jpg", "/docs", sheet, "every component on one sheet"],
  ...(existsSync(`${homeOf(slug).code}/dashboard.tsx`)
    ? [at("picture-dashboard.jpg", "/dashboard", LAPTOP, "the dashboard, 1440 by 900"), at("picture-dashboard-phone.jpg", "/dashboard", PHONE, "the dashboard, 390 by 844")]
    : [at("picture-screen.jpg", "/screen", LAPTOP, "an application screen, 1440 by 900")]),
];

const server = await serve();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
try {
  for (const { id } of theme.palettes) {
    if (only && id !== only) continue;
    kept[id] = [];
    for (const [name, page, take, use] of PICTURES) {
      const data = await take(browser, `${server.origin}/frame/${slug}${page}?palette=${id}`);
      const file = promptFile(name, data, use);
      if (!existsSync(`${home.files}/${file.at}`)) writeFileSync(`${home.files}/${file.at}`, data);
      kept[id].push(file);
    }
    writeFileSync(list, `${JSON.stringify(Object.fromEntries(theme.palettes.flatMap((one) => (kept[one.id] ? [[one.id, kept[one.id]]] : []))), null, "\t")}\n`);
    console.log(`${id}: ${kept[id].map((file) => `${file.name} ${Math.round(file.size / 1024)} KB`).join(", ")}`);
  }
} finally {
  await browser.close();
  server.stop();
}
