The scene is one module. `stage` puts things in it, `light` sets materials and lights from the tokens, and `mount(container, tokens, { files })` starts it, where `files` is the address of the folder that holds its files. It returns `{ update(tokens), seek(seconds), start(), stop(), dispose(), steps }`.

- **The still comes first.** The page paints a still picture of the scene in its container. Fetch the module once the page has settled, `await mount(...)`, then `start()`, without waiting for the visitor.
- **Do not start it** without WebGL, on a device that saves data (`navigator.connection.saveData`), under `forced-colors`, or where WebGL is drawn in software (the renderer's name says SwiftShader, llvmpipe, or software). The still stays.
- **Rest it.** `stop()` when it is out of view and when the page is hidden. Under reduced motion it draws one frame, and one more for each change. Call `update(tokens)` when the look changes.
- **Watch its frame rate**, second by second: under 45 frames a second, call the next function of `steps`. On a phone the pixel ratio is at most 1.5.
- **Text stays in the page.** The scene draws no word, and nothing that has to be read lives only in it.
- **A missing file never breaks it:** each has a stand-in in the code.

**Choosing what stands in it.** Change `stage` to show the one thing this project is about; keep the light, the materials, the camera's manner, and how it moves. The theme's words above say what may take its place.
