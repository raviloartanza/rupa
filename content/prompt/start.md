Save the module above as `scene.js` and the one below beside it as `start-scene.js`; the second is the same for every scene. Give the element that holds the still the attribute `data-scene`, and once the page is in the document call:

```js
import { startScene } from "./start-scene.js";
const view = startScene(document.querySelector("[data-scene]"), () => import("./scene.js"), { files: "/files" });
```

`files` is the folder the scene's files are served from, with or without a closing slash. Call `view.update()` after the look's custom properties change, `view.rest(true)` and `view.rest(false)` from a pause button where the project has one, and `view.dispose()` when the view goes away.

`startScene` does the rest, as its code shows: it starts nothing where a scene should not run, hands `mount` the properties of `:root` that `tokenNames` lists (names without the dashes), rests the scene while it cannot be seen, and takes its `steps` when frames are slow. A page without a bundler maps `three`, `three/webgpu`, `three/tsl`, and `three/addons/` in an import map.
