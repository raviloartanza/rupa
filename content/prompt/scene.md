The scene is one module. `stage` puts things in it, `light` sets materials and lights from the tokens, and `mount` starts it and returns `{ update(tokens), seek(seconds), start(), stop(), dispose(), steps }`.

- **The still comes first.** The page paints a picture of the scene in its container (The still, below), and the scene comes after it without waiting for the visitor.
- **Under reduced motion** it draws one frame, and one more for each change. On a phone the pixel ratio is at most 1.5.
- **Text stays in the page.** The scene draws no word, and nothing that has to be read lives only in it.
- **A missing file never breaks it:** each has a stand-in in the code.

**Choosing what stands in it.** Change `stage` to show the one thing this project is about; keep the light, the materials, the camera's manner, and how it moves. The theme's words above say what may take its place.
