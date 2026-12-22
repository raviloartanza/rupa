// Takes the pictures of the frames and the objects from the built application, for every
// theme or for the slugs named: npm run build && npm run stills [-- <slug>...]
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import { themes } from "../src/themes/index.ts";

const ORIGIN = "http://127.0.0.1:3101";

// Only the object, at 480 px, on nothing: what its stage draws around it stays in CSS.
const ALONE = `html, body { background: transparent !important; }
body * { visibility: hidden !important; }
[data-object], [data-object] canvas { visibility: visible !important; }
[data-object] { position: fixed !important; inset: 0 auto auto 0 !important; width: 480px !important; height: 480px !important; background: none !important; border: 0 !important; box-shadow: none !important; }
[data-object]::before, [data-object]::after { display: none !important; }`;

/** A page under reduced motion, so that everything is drawn once and at rest. */
async function open(browser: Browser, path: string, width: number, height: number, scale: number): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  await page.goto(`${ORIGIN}${path}`, { waitUntil: "networkidle" });
  const stage = page.locator("[data-object]");
  if (await stage.count()) {
    await page.keyboard.press("Shift"); // the object starts at the first input
    await page.locator("[data-object][data-live]").waitFor();
  }
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** One picture at each width, its file named by it. */
async function save(picture: Buffer, path: string, widths: number[]) {
  for (const width of widths) {
    await sharp(picture).resize(width).avif({ quality: 62, effort: 7 }).toFile(`${path}-${width}.avif`);
  }
}

const wanted = process.argv.slice(2);
const server = spawn(process.execPath, ["scripts/serve.mts"], { env: { ...process.env, PORT: "3101" }, stdio: "ignore" });
try {
  for (let tries = 0; !(await fetch(ORIGIN).catch(() => null))?.ok; tries++) {
    if (tries > 100) throw new Error("The built application did not start. Run npm run build first.");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const browser = await chromium.launch();
  for (const { slug } of themes.filter((theme) => !wanted.length || wanted.includes(theme.slug))) {
    const folder = `public/stills/${slug}`;
    mkdirSync(folder, { recursive: true });

    const alone = await open(browser, `/frame/${slug}/landing`, 900, 900, 2);
    if (await alone.locator("[data-object]").count()) {
      await alone.addStyleTag({ content: ALONE });
      await alone.waitForTimeout(300); // the object draws again at its new size
      await save(await alone.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 480, height: 480 } }), `${folder}/object`, [960, 480]);
    }
    await alone.close();

    for (const view of ["landing", "app"]) {
      const page = await open(browser, `/frame/${slug}/${view}`, 900, 1200, 1);
      await page.waitForTimeout(300);
      await save(await page.screenshot(), `${folder}/${view}`, [600, 300]);
      await page.close();
    }
    console.log(slug);
  }
  await browser.close();
} finally {
  server.kill();
}
