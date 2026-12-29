// Takes the stills of a scene, what stands where no scene can be drawn: run it with the project
// running, the address of a page with the scene, and the folder the stills go to:
// node stills.mjs http://localhost:3000/ public
import { chromium } from "playwright";

const [address, folder] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [name, width, height, scale] of [["still-wide", 1440, 900, 1], ["still-mid", 820, 1180, 1.5], ["still-tall", 390, 844, 1.5]]) {
  // Under reduced motion the scene rests.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  // Or the scene would not start in software.
  await page.addInitScript(() => {
    const ask = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (what) { return what === 0x9246 ? "A graphics card" : ask.call(this, what); };
  });
  await page.goto(address);
  const scene = page.locator("[data-scene] canvas");
  await scene.waitFor({ timeout: 600_000 }); // slow without a graphics card
  await scene.screenshot({ path: `${folder}/${name}.webp`, quality: 85, omitBackground: true, timeout: 600_000, style: "html, body { background: none !important } body * { visibility: hidden !important } [data-scene] canvas { visibility: visible !important }" });
  await page.close();
}
await browser.close();
