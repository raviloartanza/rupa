The still, a photograph of the project's own scene at rest, shows first, and is all there is without a graphics card. Take it when the scene shows what the project wants, and again after changing `stage`, the values{files|, or the files}. With the project running and Playwright at hand, not added to it (`npm i --no-save playwright@latest`, `npx playwright install chromium`):

```js
// stills.mjs: node stills.mjs http://localhost:3000/ public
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
```

Each shows the whole subject, lit, no words or controls. Put them in the scene's element:

```html
<div data-scene>
  <picture class="still" data-still>
    <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcset="/still-mid.webp">
    <source media="(max-aspect-ratio: 4/5)" srcset="/still-tall.webp">
    <img src="/still-wide.webp" alt="">
  </picture>
</div>
```

If none can be taken, put an empty `<div class="still" data-still></div>` there, not a space in it.
