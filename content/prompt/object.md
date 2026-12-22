The module below is plain JavaScript needing only `three`: `shape(THREE)` the geometry, `finish(THREE, tokens)` material and light, `mount(container, tokens)` runs it in an element that sizes it. `tokens` holds the custom properties, names without dashes. Under reduced motion it draws single frames; without WebGL the still stays.

- Show a still first, as `img.stage-still`: save the canvas once, or draw the silhouette in SVG.
- Fetch the module when idle; call `mount` at the first pointer movement, touch, scroll, or key.
- To swap the shape, tell your agent: "Replace the body of shape() with (your shape): one indexed BufferGeometry with shared corners, about three units wide, with normals. Keep finish() and mount()."
