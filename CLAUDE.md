# Rupa

This repository is one project of the Piloo workspace. The workflow, commits and branches, checks, and file ownership are defined in the workspace `CLAUDE.md` two folders up and apply here unchanged. This file holds only what is specific to this codebase.

The project documents: [README.md](README.md), [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [DESIGN.md](DESIGN.md), [docs/SECURITY.md](docs/SECURITY.md), [GLOSSARY.md](GLOSSARY.md).

## Commands

The workspace standard (`STACK.md`, Project conventions). The Tech Lead changes a row only when this project differs.

| Purpose | Command |
| --- | --- |
| Install | `npm ci` |
| Run locally | `npm run dev` |
| Test | `npm test` |
| End-to-end test | `npm run test:e2e` |
| Performance test | `npm run test:perf` |
| Lint | `npm run lint` |
| Typecheck | `npm run typecheck` |
| Build | `npm run build` |
| Icons from the logo | `npm run icons` |
| Previews, after a change of a theme's look (build first) | `npm run previews -- <slug>`, with `desktop` or `mobile` for one view |
| A theme's page stills, after a change of its world, camera, or default colours (build first) | `npm run stills -- <slug>` |
| A theme's prompt pictures, after a change of its look (build first) | `npm run pictures -- <slug>`, with a palette's id for that palette alone |
| A theme's whole prompt | `npm run --silent prompt -- <slug>` |

`test:e2e` and `test:perf` run against the last `npm run build` and serve it on port 3100. The fixture theme (`tests/fixtures/theme/`), and fifteen samples of it that fill the gallery (`RUPA_SAMPLES=<n>` for fewer, or for more, up to 100), are in a build only with `RUPA_FIXTURE=1`: set it for `npm run dev`, for `npm run build` before `test:e2e` and `test:perf`, and for `npm run previews -- fixture`. `npm test` and `npm run typecheck` register the themes without the fixture, which takes its previews out of `public/`: run them before the `RUPA_FIXTURE=1` build, not between it and `test:e2e`. After replacing a logo file in `src/assets/`, run `npm run icons` and commit the result.

## Code conventions

- **One source.** A theme's `recipes.css`, `motion.js`, and `scene.js` are given to a user's project as files, as they stand. Write them to be read by a stranger's agent: complete, plain, commented where a value has a reason, with no import but `three` (its `three/webgpu`, `three/tsl`, and `three/addons/...` entries are the same library) and, in a `motion.js`, `../../frame/move.js`, which the build puts at the head of the file a prompt names, no build step, and no mention of Rupa. The start every scene shares (`src/frame/start-scene.js`, `src/frame/capability.js`, `src/frame-rate.js`) is given as one file the same way: they import only each other, and the build leaves those lines and the doc comments out.
- **Design apart from content.** Nothing in a theme's styles, motion, scene, or prose names the invented application, its texts, or its figures: they live in `page.tsx` and in the modules beside it that only it needs (`app.tsx`, the specimens and the dress of the guide), so none reaches a prompt.
- **Values come from tokens.** In a theme's files every value a look can change is a custom property. A bare colour or typeface there is a mistake, and so is a bare radius, spacing, or duration: the prompt lists them by name.
- **The engine is pure.** `src/engine/` touches no DOM, no React, no clock, and no storage. Token values are made in `resolve()` and nowhere else.
- **A frame does not know the shell, and a theme does not know another theme.** Neither imports from the other; the shell reaches a frame by message only.
- **Time comes from the frame's clock.** A theme's motion and scene read the time they are given, never the browser's, so that the recorder can hold it. One exception: a scene may read `performance.now()` to cut its building into slices, which nothing drawn reads.
- **Shell motion goes through `src/motion/`.** Durations and curves are named there as in `DESIGN.md`. No component calls GSAP with numbers of its own.
- **WebGL is always the second drawing.** The DOM or a still is there first, is what assistive technology reads, and stays when WebGL fails.
- **Untrusted values fall back in silence.** Parsers never throw and never pass on what they did not recognise (`docs/SECURITY.md`, Input Validation).
- **A measure of text is given in rem, not in ch.** `ch` changes when the typeface arrives, and the line rewraps.
- **Names.** A folder or file is named by the term of `GLOSSARY.md`; a theme's slug is its name in lower case with hyphens.

## Agent skills

### Domain docs

Single-context: one `GLOSSARY.md` at the repository root. See `docs/agents/domain.md`.
