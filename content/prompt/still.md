The still is what a visitor sees first, and all a visitor without a graphics card ever sees. It is a photograph of the project's own scene at rest. Take it once the scene shows what the project wants, and again after any change to `stage`, the look's values, or the files. With the project running, and Playwright at hand without adding it to the project (`npm i --no-save playwright`, `npx playwright install chromium`):

```js
// stills.mjs: node stills.mjs http://localhost:3000/ public
import { chromium } from "playwright";

const [address, folder] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
// A laptop, an upright tablet, a phone: a picture of another shape loses the subject's edges.
for (const [name, width, height, scale] of [["still-wide", 1440, 900, 1], ["still-mid", 820, 1180, 1.5], ["still-tall", 390, 844, 1.5]]) {
  // Under reduced motion the scene draws its resting frame and holds it.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  // This browser draws without a graphics card, where the scene would not start: tell it otherwise.
  await page.addInitScript(() => {
    const ask = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (what) { return what === 0x9246 ? "A graphics card" : ask.call(this, what); };
  });
  await page.goto(address);
  const scene = page.locator("[data-scene] canvas");
  await scene.waitFor({ timeout: 600_000 }); // drawn on the processor, a frame takes a while
  await page.addStyleTag({ content: "body * { visibility: hidden !important } [data-scene] canvas { visibility: visible !important }" });
  await scene.screenshot({ path: `${folder}/${name}.jpg`, type: "jpeg", quality: 85, timeout: 600_000 });
  await page.close();
}
await browser.close();
```

Look at each picture: the whole subject, lit, with no words and no controls. Then lay them under the scene, inside its element:

```html
<div data-scene>
  <picture class="still" data-still>
    <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcset="/still-mid.jpg">
    <source media="(max-aspect-ratio: 4/5)" srcset="/still-tall.jpg">
    <img src="/still-wide.jpg" alt="">
  </picture>
</div>
```

The stylesheet fills the element with the picture and takes it away once the scene's canvas is there. Where no photograph can be taken, leave `<div class="still" data-still></div>` in its place, with nothing inside, not even a space: the stylesheet draws the look's light alone.
