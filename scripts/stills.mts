// Takes a theme's page stills from the built application (docs/ARCHITECTURE.md, Previews):
// npm run stills -- <slug>
// Build first. A still is the theme's scene at rest and nothing else, clear where the page's own
// sky shows, for a laptop, an upright tablet, and a phone. Each is named by what it holds, and the
// names in the theme's page follow. Without a graphics card a rich scene takes minutes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { homeOf } from "../src/themes/home.ts";
import { allThemes, themeBySlug } from "../src/themes/index.ts";
import { hold, keep, named, serve } from "./record.mts";

/** The window each is taken in, and the screen's pixels to a point: 1800, 1230, and 780 wide. */
const VIEWS = [
  { which: "wide", width: 1440, height: 900, scale: 1.25 },
  { which: "mid", width: 820, height: 1180, scale: 1.5 },
  { which: "tall", width: 390, height: 844, scale: 2 },
];

const slug = process.argv[2] ?? "";
const home = themeBySlug(slug) && homeOf(slug);
if (!home || !existsSync(`${home.code}/scene.js`)) {
  console.error(`Name a theme with a scene: ${allThemes.map((one) => one.slug).filter((one) => existsSync(`${homeOf(one).code}/scene.js`)).join(", ")}`);
  process.exit(1);
}
if (!existsSync(".next/standalone/server.js")) {
  console.error("Run `npm run build` first: the stills are taken from the built application.");
  process.exit(1);
}

mkdirSync(home.previews, { recursive: true });
const server = await serve();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
try {
  const files: string[] = [];
  for (const { which, width, height, scale } of VIEWS) {
    const touch = width < 1024;
    // Under reduced motion the scene holds its resting frame.
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });
    await context.addInitScript(hold);
    const page = await context.newPage();
    page.setDefaultTimeout(600_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${server.origin}/frame/${slug}`);
    await page.locator("[data-scene] canvas").first().waitFor({ state: "attached" });
    await page.locator("html[data-ready]").waitFor({ state: "attached" });
    await page.evaluate(() => window.rupaClock!.seek(2));
    await page.addStyleTag({ content: "html, body { background: transparent !important } body * { visibility: hidden !important } [data-scene] canvas { visibility: visible !important; animation: none !important }" });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.rupaClock!.seek(2));
    const picture = await page.screenshot({ omitBackground: true, scale: "device" });
    if (errors.length) throw new Error(errors.join("\n"));
    const still = await sharp(picture).avif({ quality: 58, effort: 8 }).toBuffer();
    const file = keep(home.previews, `${slug}-still-${which}`, "avif", still);
    files.push(file);
    console.log(`${which}: ${Math.round(still.length / 1024)} KB, ${home.previews}/${file}`);
    await context.close();
  }
  const path = `${home.code}/page.tsx`;
  const page = readFileSync(path, "utf8");
  const renamed = named(page, files);
  if (renamed === page) console.log(`${path} names none of them: name them there.`);
  else writeFileSync(path, renamed);
} finally {
  await browser.close();
  server.stop();
}
