# Interactive galleries, looks, and looping previews

Read on 23 December 2026 for the redesign of the gallery, without a browser: how a site behaves comes from the page it serves and from write-ups by [Codrops](https://tympanus.net/codrops/) or [mesh3d](https://mesh3d.gallery). Phone layouts are mostly unconfirmed. A line marked *Inference* is a conclusion of ours, not of the source.

## Forms of a gallery

| Form | Sites | How it works |
| --- | --- | --- |
| Endless canvas | [juanmoraromero.com](https://tympanus.net/codrops/2026/10/22/juan-mora-romero-portfolio/), [phantom.land](https://tympanus.net/codrops/2025/06/30/invisible-forces-the-making-of-phantom-lands-interactive-grid-and-3d-face-particle-system/) | Drag in any direction, with inertia. On phantom.land the camera pulls back while dragging, and the page also lists all 93 projects |
| Curved wall or dome | [pacomepertant.com](https://mesh3d.gallery/website/pacome-pertant-portfolio), [robert.leitl.dev](https://mesh3d.gallery/website/robert-leitl-dev), [inspiring.nk.studio](https://mesh3d.gallery/website/20-years-inspired-by-people-nk-studio) | Panels bend around the camera; drag, then click to open. The first has a switch between spiral and list |
| Tunnel | [lab77.sebastien-lempens.com](https://mesh3d.gallery/website/sebastien-lempen-s-lab), [joshpuckett.me](https://mesh3d.gallery/website/josh-puckett) | Scroll or arrows move forward; a panel flies one in |
| Ring or cylinder | [befirst.tokyo](https://mesh3d.gallery/website/be-first-5th-anniversary), [mathiasadolfsson.dev](https://tympanus.net/codrops/2026/11/05/mathias-adolfsson-portfolio/), [eugenetkv.com](https://mesh3d.gallery/website/eugene-tykva) | Scroll or drag turns it. On the second the clicked slide itself grows to fill the screen, and closing reverses it |

- **Finding an item is harder in depth.** Performance "deteriorated" as freedom in the third dimension grew ([Cockburn and McKenzie](https://sciweavers.org/node/46404), abstract only). In an endless list it is hard to return to an item ([Nielsen Norman Group](https://www.nngroup.com/articles/infinite-scrolling-tips/)). *Inference:* a 3D form is paired with a flat list, as several of the sites above do; 15 themes would fit in one ring, so an endless canvas repeats them.
- The one clear case found of filters inside a 3D view is [roamdial.com](https://mesh3d.gallery/website/roamdial): the dots of a globe narrow.

## Looks

- **Near black, the work as the light:** [mathiasadolfsson.dev](https://tympanus.net/codrops/2026/11/05/mathias-adolfsson-portfolio/), [bricelab.dev](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/) (a wet floor; its reflection is drawn at a third of the resolution and frozen on phones), [jesperlandberg.com](https://mesh3d.gallery/website/jesper-landberg).
- **White studio, soft shadows:** [laxspace.co](https://mesh3d.gallery/website/lax-chee-portfolio), [aikawakenichi.com](https://mesh3d.gallery/website/kenichi-aikawa-photographer).
- **Glass that bends light:** [an endless grid of glass cards over video](https://tympanus.net/codrops/2026/09/08/building-an-infinite-liquid-glass-grid-with-three-js-webgpu-and-tsl/) (an experiment, WebGPU only), [format-3.co](https://mesh3d.gallery/website/your-strategic-digital-product-agency-format-3), [oddcommon.com](https://mesh3d.gallery/website/oddcommon).
- **Real objects to handle:** [thomasgertenbach.com](https://mesh3d.gallery/website/thomas-gertenbach).

## Themes for people who build with agents

- [Refero Styles](https://styles.refero.design): a moving clip for 19 of the 20 styles on its first page; gives a `DESIGN.md`, Tailwind, CSS variables, and tokens.
- [getdesign.md](https://getdesign.md/design-md/antimetal): a still and a "Copy prompt" button.
- [awesome-design-md](https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main/README.md): swatches, type, and buttons beside the file. Content leaks into it: the Vercel file quotes that site's headline.
- [DesignPrompts](https://designprompts.dev): 12 page templates in 48 looks, on desktop and mobile, with invented companies.
- [21st.dev](https://21st.dev): live previews and "Copy prompt".
- On content, [SheCodes](https://www.shecodes.io/design-gallery/how-it-works) says "DESIGN.md only covers how things should look"; [Google's format](https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md) has a section for voice: tone, capitals, button labels.

## Looping video

- **Autoplay.** On an iPhone muted inline video plays when visible and pauses off screen ([WebKit](https://webkit.org/blog/6784/new-video-policies-for-ios/)); in Low Power Mode, or when the phone runs hot, a tap is required ([WebKit's source](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/MediaElementSession.cpp)). Chrome always allows muted autoplay ([Chrome](https://developer.chrome.com/blog/autoplay)). So the still is designed first.
- **How many at once.** No official number for the iPhone; past a limit that depends on the device `play()` fails ([WebKit bug 193449](https://bugs.webkit.org/show_bug.cgi?id=193449)). *Inference:* play one to three at a time.
- **The seam.** `loop` is a seek to the start in both engines, so a short hitch is possible. *Inference:* the last frame matches the first, and the file has no audio track. On iOS 27.0.1 VP8 and VP9 WebM loops stop after two plays and H.264 does not ([WebKit bug 326979](https://bugs.webkit.org/show_bug.cgi?id=326979)): Safari gets MP4.
- **Size.** Refero's 19 H.264 clips at 1200×750, measured: median 583 kbps, about 0.7 MB for ten seconds. VP9 was 38% smaller in one sample ([web.dev](https://web.dev/articles/replace-gifs-with-videos)); AV1 is given as 30 to 50% smaller than H.264 ([Evil Martians](https://evilmartians.com/chronicles/better-web-video-with-av1-codec)), and Safari plays it only with hardware decoding ([WebKit](https://webkit.org/blog/14445/webkit-features-in-safari-17-0/)).
- **Texture or element.** A video texture allows bending, light, and glass, but uploads each frame: 4 to 7 ms on an old iPod under iOS 15, improved since ([WebKit bug 231031](https://bugs.webkit.org/show_bug.cgi?id=231031)). A `<video>` moved by CSS 3D takes no material or geometry of three.js, and each layer costs memory ([web.dev](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)). No head-to-head test was found: it is measured in the build.
