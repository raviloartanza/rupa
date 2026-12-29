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

## The second measurement, 25 December 2026

The same devices, after the change that followed from the first (d76273d, on staging as f350d1d).

### The lamp

Laptop on battery, 1920x868, screen of 164 Hz. The PO finds the lamp sharp enough on both devices.

| Scene at rest in the hero | Frames a second | Card ms, middle / worst 1 in 20 |
| --- | --- | --- |
| As shipped, step 0 (measured twice) | 82, 92 | 10.7 / 13.3, 10.1 / 11.0 |
| Pixel ratio 1 | 117 | 5.9 / 8.2 |
| Pixel ratio 1.5 | 73 | 12.8 / 14.0 |
| Without bloom | 101 | 6.5 / 8.9 |
| Without multisampling | 117 | 5.5 / 7.9 |
| The scene alone, no passes | 118 | 5.0 / 7.4 |
| Turning, shadow redrawn | 76 | 11.8 / 13.6 |
| 4 drawings a frame | 30 | 32.8 / 34.1 |
| After all the judge's steps, 1536x695 | 144 | 6.0 / 6.6 |

The mark of 12 ms is met. First frame 2.2 s after opening the page, longest block 269 ms (737 before); no step taken.

The phone runs every row at 60, at ratio 2 and 2.5 too; 4 drawings a frame give 37, so one costs about 6.5 ms. Yet the PO sees it stutter while he scrolls through one place, the dial from close by. The page measures the hero only.

### The gallery on the phone

Two runs, canvas 856x1562 (ratio 2), one video of 780x1388. Each cell: frames a second, then the worst 1 frame in 20 in ms; a screen frame is 17.0.

| Row | First run | Second run |
| --- | --- | --- |
| At rest, as shipped, drifting | 57, 23 | 60, 21 |
| At rest, as shipped, at the end | 58, 23 | 58, 22 |
| At rest, drift held | 60, 31 | 60, 22 |
| Videos stopped | 58, 23 | 57, 23 |
| Pictures of the videos not uploaded | 60, 21 | 58, 22 |
| Without the floor's mirror | 59, 21 | 60, 21 |
| Without the light targets | 57, 23 | 60, 20 |
| Without the mist | 60, 19 | 60, 19 |
| Pixel ratio 1.5 | 60, 19 | 60, 19 |
| Pixel ratio 1 | 60, 17 | 60, 17 |
| Canvas draws nothing | 60, 17 | 60, 17 |
| Drawn 2 times a frame | 44, 30 | 48, 29 |
| Drawn 4 times a frame | 38, 35 | 40, 35 |
| Gliding, as shipped (twice) | 59, 22; 58, 23 | 59, 22; 58, 22 |
| Gliding, videos stopped | 59, 22 | 58, 23 |
| Gliding, pixel ratio 1 | 60, 17 | 60, 17 |

- **The pixels are the cause, not the videos.** With the videos stopped nothing gets better; with a quarter of the pixels every frame is on time. One drawing costs about 6.4 ms at the card's full speed; the phone lowers that speed until a frame just fits, and one in 20 then takes a third longer.
- **The mist is the dearest single part**, the floor's mirror the next. Both are soft, so they can be drawn small.
- **What was done (06b208b).** Everything soft is worked out small, and slabs and previews stay at ratio 2. Drawn in software on the build machine, so only the ratios mean anything, one drawing of the room costs 0.40 of before on the phone's canvas in mode Dark, 0.43 in Light, and 0.47 on a laptop in Dark, with about 2.35 million texture reads a frame in place of 6.5 million (an estimate). The third measurement, below, is the phone's answer.
- **In the first seconds, before the drift begins,** the canvas draws only when the video has a new picture, 30 times a second, and nearly every one of those frames is late (58 of 60, and 43 of 46; 31 to 38 ms).

## The third measurement, 25 December 2026, evening

The gallery on the same phone, after everything soft was worked out small (staging as 0ce67c0). Canvas 856x1562 (ratio 2), one video of 780x1388, the judge at step 0 throughout. A screen frame is 17.0 ms.

| Row | Frames a second | Frame ms, middle / worst 1 in 20 |
| --- | --- | --- |
| At rest and gliding, as shipped (each twice) | 60 | 17.0 / 17.0 |
| Every row with one part taken away, or at ratio 1.5 or 1 | 60 | 17.0 / 17.0 |
| Drawn 2 times a frame | 60 | 17.0 / 18.0 |
| Drawn 4 times a frame | 50 | 20.0 / 27.0 |

- **NFR-03 holds for the gallery on this phone.** No frame is late at rest or gliding, and there is room for a second drawing in every frame (44 and 48 frames a second before).
- **The first seconds are mended:** 1 late frame in six seconds (31 ms), against 58 and 43 before.
- One drawing costs about 5 ms, against 6.4: less was won than the 0.40 of the software's count, so that count tells which way a change goes and not how far.
- The first picture came 0.8 s after the page began to arrive.

The PO no longer sees the guide tremble, nor the scroll stutter at the dial. The scene's own run could not finish on the phone, because it halted on the scroll it had made itself; mended in de40e43 (see the fourth measurement).

## The fourth measurement, 25 December 2026, night: Toy World, and Object Stage on the phone

The same devices (staging as 4f4fc5c). Toy World draws on WebGL 2, which no browser here can time: "one drawing" is the frame time of four drawings, divided by four, the processor's share included.

### Toy World

| At rest | Laptop, 1920x868: frames a second, worst 1 in 20, one drawing | Phone, 856x1562: the same |
| --- | --- | --- |
| Hero (twice) | 116 and 122, 12.2, 6.1 ms | 59 and 60, 20.0 and 19.0, 6.3 and 8.5 ms |
| Station 1 | 160, 6.2, 4.6 ms | 60, 18.0, 5.8 ms |
| Station 2 | 164, 6.2, 4.5 ms | 60, 18.0, under 4.8 ms |
| Station 3 | 164, 6.4, 4.6 ms | 60, 17.0, 7.0 ms |
| Station 4, the whole planet | 138, 12.2, 6.1 ms | 57, 25.0, 9.5 ms |
| Turning | 117, 12.2, 6.1 ms | 59, 21.0, 6.8 ms |
| After all the judge's steps | 161, 6.3, 4.5 ms | 60, 17.0, under 4.6 ms |

- **NFR-03 holds, and the mark of 12 ms is met by half,** on battery at 43%. The judge took no step on either device.
- **The slow scroll:** on the phone 0 of 960 frames late; on the laptop 143 of 2475 past one and a half of its 6.1 ms, the longest 30 ms, most of them on the way out of the hero and into the whole planet.
- **The whole planet is the dearest place on the phone,** and the only one under 60 at rest.
- **It starts slowly.** The first frame comes 3.6 s after the page began to arrive on the laptop and 2.9 s on the phone, of which building the scene takes 2.2 and 1.6 s; Object Stage needs 0.4 s of 1.4 on the same phone. The longest block on the laptop is 269 ms. The still stands there meanwhile.

### Object Stage on the phone

Every row runs at 60 with a worst of 17.0 ms, at every station, at ratio 2.5, and turning. In the slow scroll 1 of 960 frames came late (32 ms), and none at the dial, where the PO had seen it stutter. The first frame comes 1.4 s after the page began to arrive. Four drawings a frame gave 60 as well, against 37 in the second measurement; why is not known, so nothing is built on it.

### The measuring page itself

On the phone the page stood up to 9 and 12 px from where the run had asked it to be, on the laptop 0. The run used to halt at more than 2 px, so that was why it never finished there: Safari reports the scroll late.

## The fifth measurement, 26 December 2026: Kinetic Type, and Toy World built faster

The same devices (staging as c40e8c0), the laptop on battery at 91%. The judge took no step in any run.

### Kinetic Type

A theme without a scene, so the page itself is timed. On the laptop, 1536x695 at ratio 1.25, the screen at 164 frames a second.

| What is done | Frames a second | Frame ms, middle / worst 1 in 20 | Late frames | Longest |
| --- | --- | --- | --- | --- |
| At rest in the hero | 148 | 6.1 / 6.2 | 14 of 445 | 67 ms |
| Pointer moving over the hero | 164 | 6.1 / 6.2 | 2 of 494 | 12 ms |
| Another day, and back | 143 | 6.1 / 12.2 | 89 of 856 | 55 ms |
| One slow scroll to the end | 148 | 6.1 / 12.1 | 233 of 2227 | 61 ms |

- **NFR-03 holds on the laptop.** The change of day, 56 frames a second in software drawing on the build machine, runs at 143 here. Late is counted against the screen's 6.1 ms, not against 60 a second.
- In each of three rows one frame took 55 to 67 ms. What it is, is not known.
- **On the phone every frame is on time:** 60 frames a second at rest, under a moving finger, in the change of day, and in the slow scroll, the longest frame 18 ms, 0 late of 1626. The finger is the run's own, made as events.

### Toy World, against the fourth measurement

| | Laptop, before | Laptop, now | Phone, before | Phone, now |
| --- | --- | --- | --- | --- |
| Building the scene | 2.2 s | 0.7 s | 1.6 s | 0.4 s |
| First frame after the page began to arrive | 3.6 s | 1.6 s | 2.9 s | 1.2 s |
| Longest block of the main thread | 269 ms | 182 ms | not told | not told |
| Hero at rest (twice) | 116, 122 | 129, 138 | 59, 60 | 57, 60 |
| The whole planet | 138 | 148 | 57, worst 25.0 ms | 59, worst 21.0 ms |
| Late frames in the slow scroll | 143 of 2475 | 62 of 2567 | 0 of 960 | 0 of 960 |

- **It starts more than twice as fast on both devices,** and better than estimated (0.9 and 0.65 s for the building). On the laptop compiling the shaders is now the dearest stage, 239 ms; on the phone the ground's picture, 128 ms.
- **The whole planet on the phone is at 59,** a frame's worst 21.0 ms, and no frame of the scroll is late.

## The sixth measurement, 29 December 2026: Liquid Glass, before its liquid was calmed

The same devices (staging as c519bd4), the laptop charging at 72%. The scene is one full-window shader, WebGL 2 without a library.

| | Laptop, 1536x695, canvas 1920x1304 | Phone, 428x781, "lite", canvas 856x2344 |
| --- | --- | --- |
| Building the scene | 0.1 s | 0.8 s |
| First frame after the page began to arrive | 0.9 s | 1.9 s |
| Hero at rest | 160, 4.5 ms by 4 drawings | 43, frame 23.0 ms, worst 35.0 |
| Stations 1, 2 | 165, 165 | 43, 46 |
| Stations 3, 4 | 165, 165, under 1.5 ms | 60, 60, 6.3 and 6.1 ms |
| Hero again, after the run | 165 | 48, 8.3 ms by 4 drawings |
| Pressed | 103, frame 12.0 ms | 39, frame 25.0 ms |
| The guide scrolled | 164 | 58, worst 24.0 ms |
| After all the judge's steps | 165 | 53, canvas 535x1465 |
| Late frames in the slow scroll | 314 of 2312, longest 18 ms | 186 of 703, longest 50 ms |
| Steps the judge took | none | the first, 6.0 s after the first frame, at 42 a second |

- **NFR-03 holds on the laptop,** pressed too, with room to spare.
- **The phone misses 60 wherever the liquid stands behind glass:** the hero, the stations 1 and 2, and most of all while pressed. Where it is dark behind the page it holds 60. The liquid has to cost about half there.
- **The run is not right on the phone:** the page stood up to 7029 px from where it was asked to be, so its slow scroll is not to be relied on. The figure counted the run's own jump home from the foot of the guide, which then stood on the measured page, as a browser that scrolls in another process tells of it late; the measure no longer counts the way of its own jumps.
- The PO found the look of the liquid, not its speed, at fault: "terlalu banyak motion", too many colours, and a tremble in every scroll.
