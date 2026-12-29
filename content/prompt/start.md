Keep `scene.js` and `start-scene.js` side by side. Give the element that holds the still the attribute `data-scene`, and once the page is in the document call:

```js
import { startScene } from "./start-scene.js";
const view = startScene(document.querySelector("[data-scene]"), () => import("./scene.js"){files|, { files: "/files" }});
```

{files|`files` is the folder the scene's files are served from. }Call `view.update()` after the look's custom properties change, and `view.dispose()` when the view goes away.
