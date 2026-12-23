# Architecture — Rupa

<!-- ARCHITECTURE owns the "how". Every decision is written with its reason; when a decision changes, its section is overwritten. Security controls live in SECURITY.md. -->

Requirements (FR, NFR) are those of [PRD.md](PRD.md); terms follow [GLOSSARY.md](../GLOSSARY.md).

The one idea everything rests on: **a theme is written once, and both the frame and the prompt are made from that one source.** The styles, the motion, and the object that a visitor sees in the frame are the very text the prompt carries. Nothing about a theme is described twice, so the two cannot drift apart.

## Technology Stack

| Layer | Technology | Reason |
| --- | --- | --- |
| Language, framework, tests, checks, hosting | TypeScript, Next.js App Router, Vitest, Playwright, Lighthouse CI, ESLint, Semgrep, this machine behind Cloudflare | Workspace standard |
| Shell styling | Tailwind CSS v4, with the tokens of [DESIGN.md](../DESIGN.md) | Workspace standard |
| Theme styling | Plain CSS with custom properties, one stylesheet per theme, no Tailwind | Deviation inside a frame only (FR-17, FR-23): the prompt carries this stylesheet as it is, and it has to work in a project that has no Tailwind |
| Theme motion | CSS and plain JavaScript, no library | The same reason: a user's agent needs to install nothing for it |
| 3D | `three`, used directly without React | FR-21, and the swinging rail. An object is a plain module, so its source runs in any stack. One WebGL library serves both. Curtains.js draws planes only and its repository has rested since April 2025. The types of what the shell uses are written in `src/rail/three.d.ts` |
| Shell animation | `gsap` with Draggable, Inertia, SplitText, CustomEase, DrawSVG, and ScrollTrigger (the gallery registers the first four; it draws its chalk lines with CSS and ties its seam to the scroll by hand) | The effects of DESIGN.md are long sequences over many elements, a rail thrown with inertia, and panels that travel between arrangements. Motion would need its paid extras or hand-written parts for the drawn lines and the split text. [Its licence](https://gsap.com/community/standard-license/) forbids use in tools that let users build animations visually in competition with Webflow. Rupa is not one: GSAP moves the shell only, no theme and no prompt contains it, and the motion setting picks between ready-made options. A feature that lets visitors author animation would need another engine |
| Page transition | The browser's View Transitions API | The browser alone is enough; a browser without it changes pages without the travel |
| Icons | `lucide-react` | Interface icons of the shell |
| Accessibility test | `@axe-core/playwright`, development only | NFR-04 asks for a measured result |

There is no database, no server route that takes input, no outside service, and no environment variable. Every page is static. A visitor's fitting lives in their browser and in the link they copy (FR-14, FR-15), so nothing has to be stored for them.

## Components

```text
content/themes/<slug>.md ─┐
content/prompt/*.md ──────┤
src/themes/<slug>/ ───────┼─► engine ─► design document, prompt ─► pattern sheet
  theme.ts                │     │
  recipes.css             │     └─► tokens ─► frame (landing, app screen)
  motion.js               │                    ▲
  object.js               │                    │ settings, by message
  landing.tsx ────────────┘                  shell (gallery, fitting room)
```

| Part | Responsible for | Knows nothing of |
| --- | --- | --- |
| **Theme** (`src/themes/<slug>/`, `content/themes/<slug>.md`) | Its data, landing, styles, motion, object, and prose | Other themes, the shell |
| **Engine** (`src/engine/`) | Pure functions: settings to tokens, contrast, settings to and from an address, the design document, the prompt, the changed lines | React, the DOM |
| **Frame** (`src/frame/`) | One view of one theme on a page of its own, live tokens, starting and resting the object | The shell's styles, the gallery |
| **App screen** (`src/app-screen/`) | The one application every theme dresses: its markup and content | Any theme |
| **Shell** (`src/shell/`) | Gallery, fitting room, alterations, pattern sheet, mode | How a theme is drawn |
| **Motion engine** (`src/motion/`) | The one `gsap.matchMedia()` context, the durations and curves of DESIGN.md, the swing | What it moves |
| **Rail scene** (`src/rail/`) | The drawn rail and hangers, the outline they share with the metal (`outline.ts`), the rail's position and speed (`state.ts`), and the WebGL rail, hangers, and cloth that take the place of the drawing | Themes; it is given pictures and positions |

- **A frame is an `iframe` of the same origin.** A theme's styles, typefaces, and width-dependent layout stay inside it, and the phone view is a real 390 px page. It is also the page FR-08 opens at full size.
- **The app screen is one component without styles.** Each theme dresses the same markup through its `recipes.css`, as CSS Zen Garden did. This keeps the themes comparable (FR-07) and makes sure the recipes cover every interface part. A theme may place decoration in the slots the component offers; it does not change the markup. A theme may also ask for the chart as two lines in place of bars (`chart: "lines"`).
- **A theme is added by its folder alone.** `src/themes/<slug>/` with `content/themes/<slug>.md` is enough: `src/themes/register.mts` writes the lists of themes (`*.gen.ts`, not committed) from the folders, after an install and before `dev`, `build`, `typecheck`, `test`, `test:e2e`, `stills`, and `prompt`, and each theme's `order` gives its place. A folder added while `npm run dev` runs needs a restart.
- **Nothing moves when a typeface arrives.** A frame page declares each typeface's stand-in face again (`src/frame/fallbacks.ts`), from Arial or a free face of the same widths.
- **A theme uses no library but `three`,** and that only in `object.js`.

### An object

`object.js` is one plain module, at most 220 lines, with its parts in this order: `shape(THREE)` returns the geometry; `finish(THREE, tokens)` returns materials and lights; `mount(container, tokens)` starts it and returns `{ update(tokens), start(), stop(), dispose() }`. Swapping the shape touches the first function only (FR-21). The sentence that says how to swap the shape is written in each theme's own prose, in that object's terms.

- A still stands in its place first. The live object starts at the visitor's first movement, touch, scroll, or key press. Its code, with `three`, is fetched four seconds after the page has loaded, or at that first input if it comes sooner, so that the library is not read while the page is settling. It compiles with `renderer.compileAsync()`, so the first interaction is not blocked.
- It stops when it is out of view or the page is hidden. Under reduced motion it never animates: it draws one frame, and one more for each change a visitor or the page makes.
- A landing page and its object talk only through the container: the page may set data attributes on it (Hardware: `data-turn`), and the object may set its own (Japandi: `data-rocking` while the top stone rocks).
- On a phone the pixel ratio is at most 1.5 and the geometry is lighter; the theme names the lighter values.
- Without WebGL the still stays.
- A theme's `motion.js` may judge its frame rate and give a lighter form for the rest of the visit (NFR-03), asking its object to rest through a data attribute on the stage. Glassmorphism does: under 45 frames a second for two seconds, while the page scrolls or the animals swim, the animals rest, panes fill instead of frosting, shadows shrink, and `data-rest` holds the ring still until it is pressed or dragged.

### The rail scene

The panels are links in the DOM with their stills, on a rail and hangers drawn in SVG, and that is what loads and what a keyboard or a screen reader uses. At the visitor's first movement, once the page has loaded, the scene is fetched (`three` and the scene, about 200 KB compressed) and one canvas turns the drawing into metal and cloth, once a visit. It holds the steel rail, hangers with their hooks and clips (one instanced mesh), and one plane per panel near the window, bent and creased in the shaders, its face painted from the panel itself.

The DOM stays the source of truth: the canvas follows the panels' computed transforms through an orthographic camera in CSS pixels, so cloth and link stay one. The rail and hangers are geometry made in code, lit by a light set made in code with `PMREMGenerator`, so the scene loads no model and no picture but the stills; the SVG is drawn from the same outline. The canvas is hidden from assistive technology and takes no pointer events.

The scene is not fetched under reduced motion, on a device that saves data, under forced colours, without WebGL, or where WebGL is drawn in software; print keeps the drawing. It sleeps when nothing moves and when out of sight, gives the drawing back while the graphics context is lost, and judges its frame rate second by second until one passes: under 45 frames a second it first steps its quality down, then gives way to the drawing for the rest of the visit (NFR-03). While clothes are carried between rail and wall, the canvas takes the wall's band and draws the carried panels in front of the metal.

## Data Model

```ts
type Theme = {
  slug: string; name: string; otherNames: string[]
  mood: 'calm' | 'refined' | 'bold' | 'playful' | 'retro' | 'futuristic' | 'technical'
  order: number                                     // its place in the gallery, lowest first; no two themes share one
  traits: string[]                                  // words search finds it by
  goodFor: ('marketing' | 'product' | 'portfolio' | 'commerce' | 'events')[]   // the two or three it is best for
  summary: string                                   // one line under the name
  accent: Oklch                                     // the default cut's accent
  baseTones: BaseTone[]                             // 3 or 4, each 'light' or 'dark', with its colour tokens and, where the theme needs them, values of its own named under its slug (own: a colour, or CSS as written, such as a blend mode), the same names in every tone
  types: TypeOption[]                               // 3 or 4 pairs, each with its scale
  corners: Option[]; densities: Option[]; motions: Option[]
  locks: Partial<Record<SettingName, string>>       // the reason, shown to the visitor; at most two
}
type Settings = { accent: Oklch; base: Id; type: Id; corners: Id; density: Id; motion: Id }
type Tokens = Record<TokenName, string>             // the same names in every theme
type Fitting = { slug: string; settings: Settings } // only what differs from the default cut is stored
```

- **Tokens** carry the same names in every theme, so the app screen and the prompt can rely on them. A theme adds names of its own under its slug. A token of its own named `<slug>-font-*` is a third face; the design document and the prompt name it with the display and body faces.
- **Accent.** The visitor's colour is brought into sRGB by lowering its chroma, then the engine derives `accent`, `on-accent` (the darker or lighter text colour, whichever contrasts more), `accent-text` (the accent moved in lightness until it reaches 4.5:1 on the ground), and `accent-soft`. Contrast is computed, never guessed (FR-12).
- **A fitting is stored** under `rupa.fitting.<slug>` in `localStorage`, the mode under `rupa.mode`, the arrangement under `rupa.arrangement`. Where the visitor left the rail (its search and filters, and the scroll) is kept under `rupa.left` in `sessionStorage`.

## Data Flow

1. **Build.** For each theme the build reads its files as text, renders both views, and writes one static file, `/patterns/<slug>.json`, with everything the prompt needs that no setting changes. Tokens a theme never reads are listed there and left out of its prompt. The prompt outlines each view's markup; a drawing (an `svg` marked `data-drawing`) is written out whole.
2. **Open a fitting room.** Settings come from the address if it has any, else from `localStorage`, else from the default cut. The frame's address carries them, so its first paint is right. The pattern file is fetched as the room opens, so copying is instant. A room is fetched when the pointer or the focus reaches its panel, not for every panel in view, which weighed on the gallery's first load.
3. **Change a setting.** The shell validates it, sends it to the frame as a message, stores it, and writes it to the address without a history entry. The frame sets the custom properties on its root; styles follow without a reload, and `update()` tells the object.
4. **Prompt.** The engine puts the tokens into the document. Only token lines depend on settings, so the changed lines are those that differ from the default cut's document.
5. **Take away.** Copy writes the prompt to the clipboard; download makes a file in the browser; the link is the fitting room's own address.

## API Contracts

| Contract | Shape |
| --- | --- |
| Pages | `/` gallery, `/themes/<slug>` fitting room, `/frame/<slug>/landing` and `/frame/<slug>/app` frame |
| Gallery address | `?q=&mood=&tone=&for=`; unknown values are ignored |
| Fitting address | `?accent=<6 hex digits>&base=&type=&corners=&density=&motion=`; ids of the theme's own options, only what differs from the default cut |
| `resolve(theme, settings): Tokens` | Pure; the only way a token value is made |
| `parseSettings(theme, params): Settings` | Never throws; a value that is missing, unknown, or locked becomes the default cut's |
| `designDocument(pattern, tokens)`, `prompt(pattern, tokens): string` | Pure; the same input gives the same text |
| Shell to frame | `{ type: 'rupa:settings', settings }` by `postMessage` to the shell's own origin |
| Frame to shell | `{ type: 'rupa:ready' }` once its first paint is done; the curtain opens on it, or after 2 s |

## Environments and Deployment

As the Hosting and Deployment sections of the workspace's `STACK.md`, with no variable and no secret in either environment. Staging: `https://staging-rupa.piloo.site`. Production: `https://rupa.piloo.site`.

- The frame pages, and the staging address, tell search engines to stay out; the gallery and the fitting rooms are in the sitemap.
- The Lighthouse runs are split over eight parallel jobs (two presets, four shares of the pages), because 16 pages in two presets and three runs would take too long in one. The pages are read from the build's prerender manifest (`scripts/perf-pages.mts`), so a new theme is measured without a change. Each job prints every page's blocking time, largest paint, layout shift, and score (`scripts/perf-figures.mts`), so that a page near a limit is seen before it fails.
- The end-to-end tests run as six parallel jobs on the runner (Chromium; laptop, tablet, phone). Two more jobs run `tests/e2e/browsers.spec.ts` in Firefox and WebKit, as a laptop and as a phone, in Playwright's image, whose version follows `@playwright/test`.

**Stills** are pictures of the frames and the objects, made by `npm run stills` with Playwright from the built application, in AVIF at the widths the gallery uses, and committed under `public/stills/`. Whoever changes a theme's look runs it for that theme in the same commit.

## Testing Strategy

| Kind | Covers |
| --- | --- |
| Unit | The engine in full: every option of every theme resolves; no accent out of a wide sample breaks the contrast of FR-12; settings survive the way to an address and back; hostile values fall back; the prompt has every section, stays under NFR-06, and names no value that is not a token |
| Theme contract | One suite run over every theme: data complete, 3 or 4 options, at most two locks, every recipe present, no library but `three`, no request to another party, typefaces from Google Fonts, each one loaded, object within its length, own values given by every tone under the slug, no part of the shared markup hidden, no time value read without its unit |
| End-to-end | Each requirement of the gallery and the fitting room at the three sizes; keyboard alone from the gallery to a copied prompt; axe on the shell and on both views of every theme; reduced motion; WebGL turned off; on every theme, touch targets of at least 44 px and a dialog that holds its fields, and every state and level at 3:1; the rail scene, with the page told it has a graphics card, since the test machines draw WebGL in software, which the scene leaves alone; in Firefox and WebKit (NFR-07), the way from the gallery to a copied and downloaded prompt and back, both views of every theme, and the ways around View Transitions, the clipboard, and WebGL |
| Performance | The home page and the 15 fitting rooms. The frame pages are measured inside their fitting rooms |
| Fidelity check | Outside CI, before the first release: a fresh agent that has never seen the theme gets the prompt in an empty project outside this repository; both views are then compared with the frame at 1440×900 and 390×844 against the prompt's checklist (NFR-05). The PO's decision: it runs on one theme, Claymorphism, before the others are built, because what it teaches changes the standard for all of them. Claymorphism is among the hardest to carry over (layered shadows, an object that dents, elastic motion), so its passing says the most about the rest. If it fails, the standard is corrected and the same theme is checked again; once it passes, the others rely on the theme contract |

## Directory Structure

| Folder | Holds |
| --- | --- |
| `content/themes/` | The prose of each theme's design document |
| `content/prompt/` | The parts every prompt shares: the task, the build order, the common checks |
| `src/app/` | Routes only: the shell under `(shell)`, the frames under `frame`, each with a root layout of its own; `global-not-found.tsx` serves an address that matches no route, which has no layout because there are two root layouts (`experimental.globalNotFound`) |
| `src/themes/` | One folder per theme; the lists of them are written from the folders by `register.mts` |
| `src/engine/`, `src/frame/`, `src/app-screen/`, `src/shell/`, `src/motion/`, `src/rail/` | The parts above |
| `src/pattern/` | The pattern of a theme: what no setting changes, gathered from its files at build time |
| `src/assets/` | The logo files, copied unchanged from the workspace |
| `src/site.ts` | The production address |
| `scripts/` | Icons from the logo, stills from the frames, the pattern files, a theme's default prompt, the server that runs the last build locally, and the list of pages the performance check measures |
| `public/patterns/`, `public/frame-boot.js` | The pattern files, written before `npm run build` and `npm run dev` and not committed; the script that holds a frame's first paint until the settings in its address apply |
| `public/stills/` | The stills |
| `tests/` | End-to-end and performance tests; unit tests sit beside their code |
| `docs/` | Project documents and research |
