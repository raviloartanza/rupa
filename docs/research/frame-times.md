# What a frame costs on the PO's devices

Measured by the PO on 24 December 2026 with `/frame/object-stage?measure` on staging (7e754ab), for the question: why is the lamp of Object Stage not sharp on his laptop, and what can a scene afford? The figures are the browser's own, rounded by it; differences under about 1 ms prove nothing.

## Laptop

AMD Radeon in the processor (`amd / gcn-5`, 0x1638), WebGPU, Chrome 159 on Windows, screen of 164 Hz, 1536x864 at pixel ratio 1.25, charger in. At step 0 the scene had 1920x868 device pixels, the screen's own resolution.

| Scene at rest in the hero | Frames a second | Card ms, middle / worst 1 in 20 |
| --- | --- | --- |
| As shipped, step 0 (measured twice) | 56, 59 | 17.0 / 19.5, 16.5 / 17.6 |
| Pixel ratio 1 | 74 | 12.8 / 14.5 |
| Pixel ratio 1.5 | 42 | 23.3 / 25.6 |
| Without depth of field | 95 | 10.4 / 10.8 |
| Without bloom | 63 | 15.2 / 17.9 |
| The scene alone, no passes | 124 | 4.6 / 7.4 |
| Turning, shadow redrawn | 53 | 18.3 / 21.0 |
| Turning, shadow not redrawn | 54 | 17.4 / 21.9 |
| With multisampling (4 samples) added | 47 | 20.7 / 21.5 |
| After all the judge's steps, 1152x521 | 148 | 3.8 / 6.9 |

First frame 2.1 s after opening the page, one block of the main thread of 737 ms at the start. In eight seconds the judge took no step, while on the theme page the same laptop stood at step 3.

## Phone

iPhone, 428x926 at pixel ratio 3, WebGPU, Safari on iOS 26.6, 59 Hz, the lite form at ratio 1.5 (642x1171 device pixels). Every row ran at 60, pixel ratio 2 included; no frame of 600 over 50 ms. The card slows itself down when it has little to do, so its own figures (13 to 14 ms) say little; four drawings in one frame still gave 57 frames a second, so one costs at most about 4.2 ms. The first frame after 15.8 s holds the time the PO typed the preview password.

The gallery on the same phone runs at 54 to 59, and at 60 only now and then while it rests (the PO's reading of the corner). Its cause is not known yet.

## What follows

- **Depth of field is the dearest part** (6.6 of 17 ms) and is computed at half resolution, which doubles thin edges such as the lamp's stem. It goes; what stands behind the lamp is blurred beforehand.
- **Multisampling costs about 4 ms** and gives the clean edges `fxaa` cannot. It fits once depth of field is gone.
- **About 4 ms go to the other passes** and are worth looking into.
- **A frame that takes 17 ms has no room at all:** whatever the page adds (dock, preview, scroll) drops it under the judge's 45, and a judge that never steps up keeps it there.
- **A phone of this class has room to spare:** its scene can be drawn at pixel ratio 2, perhaps 2.5.
