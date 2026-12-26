# Architecture — Rupa

<!-- ARCHITECTURE owns the "how". Every decision is written with its reason; when a decision changes, its section is overwritten. Security controls live in SECURITY.md. -->

Requirements (FR, NFR) are those of [PRD.md](PRD.md); terms follow [GLOSSARY.md](../GLOSSARY.md).

The one idea everything rests on: **a theme is written once, and its page, its previews, and its prompt are made from that one source.** The styles, the motion, and the scene that a visitor sees are the very text the prompt carries (the same code without indentation and blank lines, in the stylesheet without the spaces after punctuation, and in the scripts without what only Rupa's measuring page reads, with the motion's plain wiring told in words where the prompt has no room for it), and the previews are recorded from the same page. Nothing about a theme is described twice, so they cannot drift apart.

## Technology Stack

| Layer | Technology | Reason |
| --- | --- | --- |
| Language, framework, tests, checks, hosting | TypeScript, Next.js App Router, Vitest, Playwright, Lighthouse CI, ESLint, Semgrep, this machine behind Cloudflare | Workspace standard |
| Shell styling | Tailwind CSS v4, with the tokens of [DESIGN.md](../DESIGN.md) | Workspace standard |
| Theme styling | Plain CSS with custom properties, one stylesheet per theme, no Tailwind | Deviation inside a frame only (FR-23): the prompt carries this stylesheet as it is, and it has to work in a project that has no Tailwind |
| Theme motion | CSS and plain JavaScript, no library | The same reason: a user's agent needs to install nothing for it |
| 3D | `three`, used directly without React | The canvas, and the scenes that hold objects. A scene is a plain module, so its source runs in any stack. A scene meant to look real uses its `WebGPURenderer` with TSL (`three/webgpu`, `three/tsl`, `three/addons/...`), as the workspace's `TOOLKIT.md` asks; the canvas and the other scenes stay on `WebGLRenderer` |
| Full-screen shaders in a theme | WebGL 2 with GLSL, without a library | Where a scene is one surface drawn by a shader (a ribbon, a pane that bends light), the browser alone builds it, and the user's project is spared about 150 KB. A theme uses this or `three`, never both |
| Shell animation | `gsap` with CustomEase and Flip | The opening, the flights, the gathering, and the breathing bars are sequences over many elements that must be interrupted anywhere. It also drives the camera, so one clock moves DOM and canvas. [Its licence](https://gsap.com/community/standard-license/) forbids use in tools that let users build animations visually in competition with Webflow. Rupa is not one: GSAP moves the shell only, and no theme and no prompt contains it |
| Icons | `lucide-react`, and the GitHub mark as one path from Simple Icons | Interface icons of the shell |
| Recording the previews | Playwright, with `ffmpeg-static` as a development dependency | Frames are taken by the browser the tests already use; the encoder ships as an npm package, so the machine needs no installation. Neither reaches a visitor |
| Accessibility test | `@axe-core/playwright`, development only | NFR-04 asks for a measured result |

There is no database, no server route that takes input, no outside service with a key, and no environment variable. Every page is static. A visitor's look lives in their browser and in the link they copy (FR-19, FR-20), so nothing has to be stored for them.

## Components

```text
content/themes/<slug>.md ─┐
content/prompt/*.md ──────┤
src/themes/<slug>/ ───────┼─► engine ─► design document, prompt ─► dock
  theme.ts                │     │
  recipes.css             │     └─► tokens ─► frame ─► recorder ─► previews, stills
  motion.js               │                    ▲                        │
  scene.js                │                    │ look, by message       ▼
  page.tsx                │                  theme page ◄── flight ── gallery (canvas, flat)
public/files/<slug>/ ─────┘
```

| Part | Responsible for | Knows nothing of |
| --- | --- | --- |
| **Theme** (`src/themes/<slug>/`, `content/themes/<slug>.md`, `public/files/<slug>/`) | Its data, page, styles, motion, scene, files, and prose | Other themes, the shell |
| **Engine** (`src/engine/`) | Pure functions: look to tokens, a palette from one colour, contrast, look to and from an address, the design document, the prompt | React, the DOM |
| **Frame** (`src/frame/`) | One theme on a page of its own, live tokens, starting and resting the scene, the clock the recorder may hold | The shell's styles, the gallery |
| **Canvas** (`src/canvas/`) | The lattice, the camera, slabs, light, mirror, mist, and the videos on the slabs | Themes; it is given names, videos, stills, and colours |
| **Shell** (`src/shell/`) | Gallery, navbar, theme page, dock, mode | How a theme is drawn |
| **Motion** (`src/motion/`) | The durations and curves of DESIGN.md, the flights, and how an element grows out of its control, slides, runs its size, or carries a mark | What it moves |

### A theme

- **A frame is an `iframe` of the same origin.** A theme's styles, typefaces, and width-dependent layout stay inside it. On the theme page it fills the window, and the dock floats over it.
- **Each theme composes its own hero and story.** What keeps the prompt whole is a contract, not a shared markup: every core component of the PRD stands in the guide and is marked `data-part="<name>"`, with its states, and the contract tests look for each.
- **The guide has one skeleton and 15 dresses.** Its contents, their order, a component's room, the foundations read from the tokens in force, and the button that plays a motion again are the frame's (`src/frame/guide/`), so that they are the same everywhere and are built once. A theme gives its specimens and the dress of the guide, in files of their own beside `page.tsx`. Neither they nor the skeleton go into a prompt: what makes a component is in `recipes.css` and `motion.js` alone, and the theme's prose says how screens are composed from them.
- **A state is shown without touching the recipes.** The guide's copies of the styles are made from `recipes.css` at build time, with the states of a pointer and a keyboard turned into attributes, so a prompt carries no selector that only the guide needs.
- **What a theme gives its guide.** `specimens.tsx` exports `specimens` (the type `Specimens` of `src/frame/guide/types.ts`): a title, a lead, a sample word, the theme's icons, and for each core component a large example marked `data-part`, its states and how each is drawn, and the steps that play its motion again; `dress.css` beside it is the look of the rooms. The page takes the guide as its `guide` property and places it after the story. Rooms out of sight are skipped (`content-visibility: auto`, with an estimated height for each width), so the browser's own smooth scrolling would miss its room.
- **The way to a room.** A press in the contents, and the dock's "Components", move the page once, not through the rooms between: scrolled through, they take their true heights on the way, and the PO saw the page tremble on his phone (the cause was never reproduced; this way has none of the movement it could come from). A view transition holds the old picture while the page goes there and draws what is around the place; then the new place comes over the old one, which stays still and whole under it: from a step of 16 px in the direction of travel, faded in over the first 45% of the way, in one and a half times `--duration-move` kept between 900 and 1100 ms (where there are no view transitions the place is there at once and comes to rest from the same step). So no frame between them is dark or empty, and nothing in it reads as scrolling, which the PO likes less than a blink. The contents stay in place meanwhile. A press, a wheel, a touch, or a key ends it at once. Under reduced motion, and for an address that names a room, the page is there at once.
- **The text stands in front of the scene.** The canvas lies behind the page's text and cuts none of it (PRD, The theme).
- **Its motion is one module.** `motion.js` exports `mount(root)`, which returns `{ start(), stop(), seek(seconds), dispose() }`. It holds what moves and answers in the style alone. What the invented application does (its bag, its prices) is wired in a module beside `page.tsx`, and no prompt carries it. The prompt carries it whole as long as the limit of 120,000 characters leaves room, because a stranger's agent fails first at what it has to write itself. Where there is none, plain wiring, which a framework project writes its own way (menus, dialogs, tabs), may stand between `// [wiring]` and `// [/wiring]`: the prompt then carries the words above `// [code]` and leaves the code out; nothing the carried code calls or reads stands between the two marks. What makes the theme itself, such as its answer to the pointer or its change of view, is never left out: a page made of the prompt's outline, stylesheet, and script alone does it. In a stylesheet, rules between `/* [wiring] words */` and `/* [/wiring] */` stay out the same way. A prompt's scripts are given without the spaces they read without; every word, comment, string, and line stays.
- **A change of the page goes through `move()`.** A row that comes or goes, words that change where they stand, a card that grows, a sorted table: `src/frame/move.js` makes the change, slides what stays, grows what comes, fades what goes, and turns back midway. A theme's motion imports it, every prompt carries it, and a theme gives only its durations and curves. View transitions were weighed and left: in Chromium a press during one is lost and turning back jumps.
- **The code asks for a token by its whole name.** The build leaves out of a prompt the tokens no file names, and a name put together in code would be lost.
- **A theme is added by its folder alone.** `src/themes/<slug>/` with `content/themes/<slug>.md` is enough: `src/themes/register.mts` writes the lists of themes (`*.gen.ts`, not committed) from the folders, after an install and before `dev`, `build`, `typecheck`, `test`, `test:e2e`, `previews`, and `prompt`, and each theme's `order` gives its place. It also writes each theme's two routes, `src/app/frame/(themes)/<slug>/page.tsx` and `src/app/(shell)/themes/(each)/<slug>/page.tsx` (not committed), so that a page loads its own theme's typefaces and styles alone. A theme stands in the gallery once both its previews are recorded.
- **A realistic scene names its techniques.** Its prose has a section `Techniques` (what is seen, its form on a large screen, its form on a phone); the prompt and the design document then carry `content/prompt/techniques.md` and that section. A theme without such a scene carries neither.
- **Nothing moves when a typeface arrives.** A frame page declares each typeface's stand-in face again (`src/frame/fallbacks.ts`), from Arial or a free face of the same widths.

### A scene

`scene.js` is one plain module, at most 500 lines, that a stranger's agent can read. Its parts, in this order: `files`, the names and what each is for; `tokenNames`, the properties of the look it takes, each written whole; `stage(...)`, what stands in the scene; `light(...)`, materials and lights from the tokens; `mount(container, tokens, { files })`, which builds it and returns `{ update(tokens), seek(seconds), start(), stop(), dispose(), steps }`. The frame starts and rests it; `steps` are the ways it makes itself cheaper, each `{ take(), undo() }`: taken one by one, in order, as the frame rate asks, and undone one by one, the last taken first, once it runs at full rate again. A block between `// [measure]` and `// [/measure]`, and the calls to what it holds, stay out of the prompt. A scene may read `performance.now()` to cut its building into slices by time; nothing drawn reads it.

- **The still comes first, the scene follows by itself.** The scene's code is fetched once the page has settled, compiled with `renderer.compileAsync()`, and started without waiting for the visitor (FR-12). On the theme page no preview plays over it: the page begins with the theme's ground and its words, and the scene comes in with the theme's opening movement when it is ready; the still is shown only where no scene will come. Under reduced motion and on a device that saves data, the still covers it instead.
- **One start for every scene.** `src/frame/start-scene.js`, with `src/frame/capability.js` (whether a device may start one) and `src/frame-rate.js` (the judge of the frame rate), is plain JavaScript that the frame runs and that a prompt with a scene carries whole, without its import lines and doc comments.
- **It is not started** without WebGL, on a device that saves data, under forced colours, or where WebGL is drawn in software: there the still stays. The tests and the recorder tell the page that it has a graphics card.
- **It is measured on real devices.** `/frame/<slug>?measure`, on a staging address only, runs the scene for little more than a minute in several qualities, one after another, and shows the figures with the graphics card, the screen, and the steps the judge took; one button copies them. It switches passes off from outside, by patching three's classes for the length of the run (`src/measure/probe.ts`), so an upgrade of three is checked against it. A scene's rows are pixel ratios 1 and 1.5, 2 and 2.5 where the screen has them, and multisampling added or taken away, by what the scene draws with. A scene that follows a story also has a row at rest at each station, and one slow scroll from the hero to the end and back, which counts the late frames, says between which stations they came, and names the longest. The run scrolls the page itself and owns the scroll: a position other than the one asked for is put right and never halts it, a row is timed once the page stands at its station and says so where it never does, and the report names the furthest the page was seen from where it was asked to be. It also says when the scene was asked for and what each stage of its start took, from the `performance.measure` entries named `scene <stage>`. A theme without a scene says in `run` (`src/engine/types.ts`) what its page is used with, the element the pointer moves over and what is pressed in turn; its run has four rows: at rest in the hero, the pointer moving over it, each press there and back, and one slow scroll to the end (`src/measure/page-run.ts`). A hidden tab, another zoom, or another width halts the run; on a touch screen a change of height alone does not, because the browser's bar comes and goes. What a scene gives up, and when, is decided from these figures, kept in [research](research/frame-times.md). `/?measure` does the same for the gallery's canvas: it watches the gallery as a visitor gets it, then changes one thing at a time, at rest and gliding, and measures the shipped state again at the end. The canvas hands it one handle, `window.__rupaBench`, set only where the address asks to be measured; all else it wraps from outside for the length of the run (WebGL 2's methods for this canvas, `play`) or listens to (the animation clock), and then puts back (`src/measure/gallery.ts`).
- It stops when it is out of view, when the page is hidden, and when the shell's pause is on. Under reduced motion it draws one frame, and one more for each change.
- **It judges its frame rate** second by second: under 45 frames a second it steps down, as its `steps` name them, in the order the theme's direction gives (what is noticed least first, the resolution of the main object last). The seconds in which the scene starts are not judged, nor those after a step, and one slow second alone, a hitch, takes no step. After ten seconds at the screen's rate, or at 60, it undoes the last step; a step that fails twice stays down for the visit, so that the picture does not go back and forth (NFR-03).
- **A scene meant to look real** falls back from WebGPU to WebGL 2 by itself. A phone takes the lighter form of each technique and textures of 512 px, a large screen at most 1024 px.
- Text is always in the DOM. A scene draws no word. Where a scene moves the camera with the story, it marks a screen `data-away` until the camera is there, and the theme's styles hold that screen's words back, so that no words stand over the picture of another place; `dispose()` clears the mark.
- **What does not move is worked out once.** A pattern that would be computed for every pixel of every frame (Object Stage's travertine) is drawn at the start into a picture laid out by the part's own shape, a piece a frame, sized to the screen.
- **The prompt carries the camera place of the first screen alone,** so the camera's code holds for one place or many.
- **Every file has a stand-in in code**, so the scene works, plainer, when a file does not arrive (FR-25).

### Files

`public/files/<slug>/` holds what a theme needs beside its code, served at `/files/<slug>/<name>`. A changed file gets a new name, so an address never changes its content and is cached for good. `files.json` in the folder gives each file's name, size, SHA-256, source, licence, and use, with `phone: false` on a file a phone leaves out; a test compares it with the folder and refuses any licence but CC0 or our own. Formats are those `three` or the browser reads without a decoder of its own to install: GLB, WebP or AVIF, and HDR. This deviates from the KTX2 that `TOOLKIT.md` (Realistic shaders) asks for, by the PO's choice: with KTX2 every user's project would have to carry a transcoder and allow WebAssembly in its security policy. The cost is several times the graphics memory for each texture, so textures are few and small. The prompt lists address, size, and SHA-256, and has the agent download them into the user's project; no user's application ever loads from Rupa.

### The canvas

- **The DOM is the source of truth.** The page is served with the opening sentence and the themes as a list of links with stills, dressed as the flat page. That is what loads, what a search engine and a screen reader read, and what stays where the canvas does not run (the same conditions as for a scene). After the page has loaded, the canvas is fetched and takes over; a visitor who never sees the change is the aim. The canvas is built in the shell's layout (`src/shell/room.tsx`) and kept, asleep, while the visitor is inside a theme. The flat page waits out of sight while the canvas is coming, marked by a short inline script before the first paint, and comes back by itself after 8 seconds if the canvas never does. It waits the same way while an address that asks for some themes (`q`, `kind`, `mood`, `tone`) has not yet narrowed it.
- **The lattice.** The canvas holds only the slabs in view and a ring around them, and reuses them while it moves: each asks `lattice(column, row)`, a pure function, which theme it shows. So endlessness costs nothing.
- **Videos.** Each theme has one `<video>`, muted, inline, looping, without a sound track, and one texture, whichever slabs show it. Those in view play, nearest the middle first, as many as the device holds: on a laptop up to six, on a tablet three, on a phone one. When more than a tenth of their frames are dropped over two seconds, one fewer plays, never fewer than one, and the panel in front plays longest (`src/canvas/video-judge.ts`). The others keep their last frame while they are near. **Only the nearest are held:** as many videos as may play and as many again (12, 6, 2), and more only where more are in view; the rest let go of their element, their decoder, and their texture and show their still, and a still's texture is held only for the slabs that stand, and under a search or a filter, where every match stands, only for those near the window. So what the gallery holds depends on the window and never on the number of themes, and a slab in view never changes from its video to its still. The grid keeps the same rule. `requestVideoFrameCallback` uploads a texture only when there is a new frame. When `play()` is refused (Low Power Mode on an iPhone), stills stay and "Pause" shows as paused, so that a tap starts them. On a device that saves data no video is fetched before the visitor presses play. Between the grid and the canvas the video element itself is handed over, in both directions, so that a preview goes on from the same moment; a panel the grid holds no element for flies as its still.
- **Light.** For each playing video a target of 8 by 5 points is drawn from its texture; neighbours, mist, and floor read their colour from it. The floor mirrors the slabs at a quarter of the resolution, blurred. What is soft is worked out small and laid large: the mist in a target of a quarter of the window's size in CSS pixels, the blurred colour of the floor in one of half the floor's size, each dithered at the full size as it is laid; the light one slab throws on another is worked out at the corners of a finer mesh, not at every pixel. No shadow map: in mode Light shadows are soft quads. Light is added and mirrored in linear colour and written as sRGB, and what is dimmed is dithered, so that mist and dark areas show no bands. A preview in full is drawn pixel for pixel.
- **Flight.** The camera moves at the slab while the slab's picture melts into the theme's ground (`ground` of the look that will be shown, not of the default); once the window is that one colour, the theme page, which begins with the same colour, takes over, and the canvas is left asleep, not thrown away, so the way back is instant. The frame is fetched at the press at the latest, so that its words are there when the colour is. On an address opened directly the canvas is built when the visitor goes back.
- It draws only when something moves or a video has a new frame; on a phone or a tablet it also draws every frame while a preview plays and the drift has not begun, because a phone that drew only for each new picture was late on nearly every one. It sleeps when hidden.
- **It steps down, and up again, like a scene**, under 45 frames a second (22.5 on a screen held to 30 Hz): pixel ratio 2, 1.5, 1.25, 1; videos on a laptop 6, 5, 4, 4, on a tablet 3, 3, 2, 2, on a phone 1; the mirror goes at the last step. If that does not hold the rate, the grid takes over. One judge of the frame rate (`src/frame-rate.js`) serves the scenes and the canvas. Tests set `window.__rupaGraphicsCard` to run it on software WebGL; its handle is then at `window.__rupaCanvas`, and `window.__rupaGovernor = false` leaves the frame rate and the previews unjudged.

### Previews

`npm run previews -- <slug>` records a theme from the built application (`desktop` or `mobile` after the slug records that view alone): Playwright opens the frame at its default look with the clock held (`seek`), runs the theme's loop, takes one picture per frame, and encodes them. A held clock takes hold only once the animations and transitions that the start of the page set off have ended. **The loop** (`loop` in `theme.ts`) is its length, 7 to 9 seconds, and the values the hero goes through in it, each ending where it began; what moves by itself in the hero comes round in the same time. So the last frame leads into the first without a fade (FR-02), and the recorder refuses a loop whose seam shows. The values are set as the hero's own controls would set them, without a pointer, a press, or a scroll: Object Stage's lamp dims slowly and comes up again while it turns a little. Held time makes every frame exact on a machine without a graphics card. Three browsers record side by side, each running the loop up to its part without drawing; a theme without a scene of objects takes this machine about five minutes. A realistic scene is drawn in software at several seconds a frame, and three browsers then get in each other's way: one browser (`RUPA_WORKERS=1`) took 104 minutes for 12 seconds of Object Stage. So a change of its look is recorded once, after the last correction. The desktop view is laid out at 1280×800; its size is twice that of a panel at rest on a laptop, and the mobile one, laid out at 390×694, twice the part of a phone's screen that a browser leaves to a page, which a panel fills in the flight. Sizes and limits are in `src/previews.ts`. The encoder works at CRF 18 and goes coarser only to fit; the recorder's browser runs without font hinting, so that text is spaced as on a screen.

| | Desktop | Mobile |
| --- | --- | --- |
| Size | 1440×900, 60 frames a second | 780×1388 (9:16), 30 frames a second |
| Shown on | Laptop, tablet | Phone |
| Limit (NFR-08) | 2.5 MB | 1.5 MB |

One format, H.264 in MP4 with the index at the front: every browser of NFR-07 plays it in hardware, and Safari on iOS 27 stops looping WebM ([research](research/gallery-and-previews.md)). The first frame, in AVIF, is the still. Both are committed under `public/previews/`, with a hash in the name. Whoever changes a theme's look records it again in the same commit. The folder also holds a theme's page stills where they are photographed from its scene, `<slug>-still-<size>.<8 hex>.avif` (wide 1440x900, mid 820x1180, tall 390x844, transparent where the sky shows): whoever changes the world, the camera, or the default colours takes them again with `npm run stills -- <slug>` after a build. That command (`scripts/stills.mts`) shares the server and the held frame with the recorder (`scripts/record.mts`) and writes the new names into the theme's page.

## Data Model

```ts
type Theme = {
  slug: string; name: string; otherNames: string[]
  order: number                                  // its place in the gallery; no two share one
  mood: 'calm' | 'refined' | 'bold' | 'playful' | 'futuristic' | 'technical'
  kinds: Kind[]                                  // two or three: work-tools, shops, finance, learning, media, events, portfolios, stays, developer-tools
  traits: string[]                               // words search finds it by
  application: string                            // one line: what the invented application is
  palettes: Palette[]                            // five; the first is the default
  pairs: Pair[]                                  // five; the first is the default
  turn: number                                   // 0 to 1: the share of the way by which an own colour turns the hue of the other colours
  tokens: Tokens                                 // what no look changes: sizes, spaces, corners, shadows, durations, and the theme's own
  loop: Loop                                     // what the hero goes through in its preview, and in how many seconds
}
type Palette = { id: Id; name: string; tone: 'light' | 'dark'; colours: Colours; own?: Record<string, string> }
type Look = { palette: Id | { own: Oklch }; pair: Id }
type Tokens = Record<TokenName, string>          // the same names in every theme, beside those under its own slug
```

- **Tokens** carry the same names in every theme, so the prompt and the core components can rely on them. A theme adds names of its own under its slug, the same in every palette. A scene takes its colours from tokens only.
- **Own colour.** The engine makes a palette from one colour: it brings the colour into sRGB, sets it as the accent, turns the hue of the default palette's other colours towards it by the share the theme gives (0 for a theme whose ground must stay, 1 for one that is all colour), and moves lightness until every pair of the contract has its contrast. Contrast is computed, never guessed (FR-18).
- **Stored** in `localStorage`: `rupa.look.<slug>` (only what differs from the default look), `rupa.mode`, `rupa.arrangement`, `rupa.seen`. In `sessionStorage`: `rupa.left`, the place on the canvas with its search and filters.

## Data Flow

1. **Build.** For each theme the build reads its files as text, renders its page, and writes one static file, `/patterns/<slug>.json`, with everything the prompt needs that no look changes. Tokens a theme never reads are left out of its prompt.
2. **Open a theme.** The look comes from `localStorage`, else it is the default; the page's own address carries none. The frame's address carries it, so its first paint is right. The pattern file is fetched as the page opens, so copying is instant. The frame is fetched when the pointer or the focus rests on a panel.
3. **Change the look.** The shell validates it, sends it to the frame as a message, and stores it. The frame sets the custom properties on its root, and `update()` tells the scene.
4. **Take away.** The engine puts the tokens into the document. Copy writes the prompt to the clipboard; download makes a file in the browser.

## API Contracts

| Contract | Shape |
| --- | --- |
| Pages | `/` gallery, `/themes/<slug>` theme page, `/frame/<slug>` frame |
| Gallery address | `?q=&kind=&mood=&tone=`; unknown values are ignored |
| Look in the frame's address | `?palette=<id>` or `?own=<6 hex digits>`, `&pair=<id>`; only what differs from the default look |
| `resolve(theme, look): Tokens` | Pure; the only way a token value is made |
| `parseLook(theme, params): Look` | Never throws; a value that is missing or unknown becomes the default's |
| `designDocument(pattern, tokens)`, `prompt(pattern, tokens): string` | Pure; the same input gives the same text |
| Shell to frame | `{ type: 'rupa:look', look, spread? }` (`spread`: the new look comes in from the dock upward), `{ type: 'rupa:pause', paused }`, `{ type: 'rupa:guide' }` (the dock's "Components": the frame goes to `#guide` and gives it the keyboard) by `postMessage` to the shell's own origin |
| Frame to shell | `{ type: 'rupa:ready' }` once its scene, or its still where there is none, is painted: the scene's part of the opening movement begins on it. `{ type: 'rupa:key', key: 'h' \| 'Escape' }` when one of the dock's keys is pressed while the frame has the focus. Escape is not sent while a modal dialog is open in the frame: the dialog takes it. `{ type: 'rupa:guide', shown }` when the guide comes into or leaves the upper half of the window |

## Environments and Deployment

As the Hosting and Deployment sections of the workspace's `STACK.md`, with no variable and no secret in either environment. Staging: `https://staging-rupa.piloo.site`. Production: `https://rupa.piloo.site`.

- On a host name that starts with `staging-` a corner at the top left shows the frames per second and the quality step of the gallery's canvas, and of the scene on a theme page (`src/meter.ts`), so that the PO's devices can be read. Production and a local build never show it, and nothing of it reaches a prompt.
- The frame pages, and the staging address, tell search engines to stay out; the gallery and the theme pages are in the sitemap.
- Files, previews, and stills carry a hash or a name that never changes its content, and are cached for a year. Videos are served with byte ranges, without which Safari does not play them.
- Cloudflare counts visits by adding its script to every page, the frames too: in its figures the paths under `/frame/` are parts of a theme page, not visits.
- The Lighthouse runs are split over parallel jobs, and the pages are read from the build's prerender manifest (`scripts/perf-pages.mts`), so a new theme is measured without a change. Each job prints every page's figures (`scripts/perf-figures.mts`). The runner draws WebGL in software, so these runs measure the page without its scene; the scene's own cost is measured by the Engineer on every theme, in frame times and in the longest block of the main thread, and by the PO's devices (NFR-03). A theme page's text content holds the data of its look and its code, hundreds of thousands of characters, so a typeface is asked for with the different letters in it and never with the whole of it, and what only an opened menu shows is drawn when the menu opens.
- The end-to-end tests run as parallel jobs on the runner (Chromium; laptop, tablet, phone), with two more for Firefox and WebKit (`tests/e2e/browsers.spec.ts`) in Playwright's image, whose version follows `@playwright/test`. One more job, "100 themes", builds with `RUPA_SAMPLES=100`, runs `tests/e2e/many.spec.ts` at the three sizes, and measures the gallery with Lighthouse (`LH_ONLY=/`).

## Testing Strategy

| Kind | Covers |
| --- | --- |
| Unit | The engine in full: every look of every theme resolves; no own colour out of a wide sample breaks the contrast of FR-18; a look survives the way to an address and back; hostile values fall back; the prompt has every section, stays under NFR-06, names no value that is not a token, and carries none of the preview's names or texts. The lattice: no theme beside itself, the same place gives the same theme |
| Theme contract | One suite over every theme: data complete, five palettes and five pairs, every core component and state present in the guide, in its order, one library at most, no request to another party, typefaces from Google Fonts and each one loaded, scene within its length and alive with its files refused, every token the styles, the motion, and the scene ask for present in the prompt, every class its outlines name with a rule, files listed with source, licence, and matching SHA-256, previews and stills present and within NFR-08, no time value read without its unit, the prompt's stylesheet through `lightningcss` for Vite's targets with no error or warning, its scripts calling nothing they only tell the reader to write, every pseudo-element it moves still under reduced motion by a rule of its own, and the brand, made a link, with a pointed and a current look |
| End-to-end | Each requirement of the gallery and the theme page at the three sizes; keyboard alone from the gallery to a copied prompt; axe on the shell and on every theme; reduced motion; pause; a device that saves data; WebGL turned off; the gallery with 100 themes, which holds no more videos and textures than with 15; touch targets of at least 44 px; every state at 3:1; in Firefox and WebKit the way from the gallery to a copied and downloaded prompt and back, and every theme, with Object Stage's controls worked; for every theme a dialog and its tabs a frame at a time, a full bar at 320, 480, 600, 720 by 450, and 820, five choices of a segmented control on a phone, and the prompt's scene run on an empty page; `move()` itself |
| Performance | The gallery and the 15 theme pages. CI draws WebGL in software, which the canvas refuses, so Lighthouse measures the gallery's served, flat page, with 15 themes and with 100 |
| Prompt check | Outside CI, once per pilot (NFR-05): a fresh agent that has never seen the theme gets the prompt in an empty project outside this repository, with a short brief of an application of another kind (Object Stage: a clinic's booking, and a library's desk for its 25 components; Toy World: a bank for families, and a pet sitting club after its correction; Kinetic Type: a warehouse's stock). The result is judged at 1440×900 and 390×844 against the prompt's checklist and beside the theme. What fails corrects the standard, and the same theme is checked again. The other 12 rely on the theme contract |

A build with `RUPA_FIXTURE=1` has the fixture theme with its page and frame, and fifteen samples of it (`tests/fixtures/samples`) that fill the gallery (`RUPA_SAMPLES=<n>` for fewer or more; more than fifteen share the fifteen's pictures under names of their own); the fixture itself is not listed there. No other build holds any of them.

## Directory Structure

| Folder | Holds |
| --- | --- |
| `content/themes/` | The prose of each theme's design document |
| `content/prompt/` | The parts every prompt shares: the task, the build order, the common checks, and how a scene is started and its still taken |
| `src/app/` | Routes only: the shell under `(shell)`, the frames under `frame`, each with a root layout of its own; `global-not-found.tsx` serves an address that matches no route, which has no layout because there are two root layouts (`experimental.globalNotFound`) |
| `src/themes/` | One folder per theme; the lists of them are written from the folders by `register.mts` |
| `src/engine/`, `src/frame/`, `src/canvas/`, `src/shell/`, `src/motion/` | The parts above; `src/frame/guide/` is the skeleton of every theme's guide |
| `src/press.ts` | What a press does that is made while a view transition runs, shared by the shell and a frame |
| `src/measure/` | The measuring pages of a frame and of the gallery, loaded only for `?measure` on a staging address |
| `src/pattern/` | The pattern of a theme: what no look changes, gathered from its files at build time |
| `src/assets/` | The logo files, copied unchanged from the workspace |
| `src/site.ts` | The production address |
| `scripts/` | Icons from the logo, the recorder, the command that takes a theme's page stills, the pattern files, a theme's default prompt, the server that runs the last build locally, and the list of pages the performance check measures |
| `public/files/`, `public/previews/` | The themes' files; the previews and stills |
| `public/patterns/`, `public/frame-boot.js` | The pattern files, written before `npm run build` and `npm run dev` and not committed; the script that holds a frame's first paint until the look in its address applies |
| `tests/` | End-to-end and performance tests; unit tests sit beside their code |
| `docs/` | Project documents and research |
