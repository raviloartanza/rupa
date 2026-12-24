Save the module above as `scene.js` and the one below beside it as `start-scene.js`; the second is the same for every scene. Give the element that holds the still the attribute `data-scene`, and once the page is in the document call:

```js
import { startScene } from "./start-scene.js";
const view = startScene(document.querySelector("[data-scene]"), () => import("./scene.js"), { files: "/files" });
```

`files` is the folder the scene's files are served from, with or without a closing slash. Call `view.update()` after the look's custom properties change, `view.rest(true)` and `view.rest(false)` from a pause button where the project has one, and `view.dispose()` when the view goes away.

`startScene` does the rest. It starts nothing without WebGL 2, where WebGL is drawn in software, on a device that saves data, or under forced colours. Else it waits until the page is quiet, hands `mount` the custom properties that `tokenNames` lists (by their names without the dashes, read from `:root`), rests the scene out of view and on a hidden page, and takes the next of its `steps` after each second under 45 frames, or under 22.5 on a screen held to 30. A page without a bundler maps `three`, `three/webgpu`, `three/tsl`, and `three/addons/` in an import map.
