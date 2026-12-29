The still, a photograph of the project's own scene at rest, is seen only where no scene starts. Take it once the scene is as wanted, and again after changing `stage` or the values{files|, or the files}. With the project running and Playwright at hand, not added to it (`npm i --no-save playwright@latest`, `npx playwright install chromium`), run `node stills.mjs http://localhost:3000/ public`. Each shows the whole subject, lit, no words or controls. Put them in the scene's element:

```html
<div data-scene>
  <picture class="still" data-still>
    <source media="(max-aspect-ratio: 4/5) and (min-aspect-ratio: 3/5)" srcset="/still-mid.webp">
    <source media="(max-aspect-ratio: 4/5)" srcset="/still-tall.webp">
    <img src="/still-wide.webp" alt="">
  </picture>
</div>
```

Without one, put an empty `<div class="still" data-still></div>` there.
