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
| Stills, after a change of a theme's look (build first) | `npm run stills` |
| A theme's whole prompt | `npm run --silent prompt -- <slug>` |

`test:e2e` and `test:perf` run against the last `npm run build` and serve it on port 3100. After replacing a logo file in `src/assets/`, run `npm run icons` and commit the result.

## Code conventions

- **One source.** A theme's `recipes.css`, `motion.js`, and `object.js` are read as text into the prompt. Write them to be read by a stranger's agent: complete, plain, commented where a value has a reason, with no import but `three`, no build step, and no mention of Rupa.
- **Values come from tokens.** In a theme's files every value a setting can change is a custom property. A bare colour, radius, spacing, or duration there is a mistake.
- **The engine is pure.** `src/engine/` touches no DOM, no React, no clock, and no storage. Token values are made in `resolve()` and nowhere else.
- **A frame does not know the shell, and a theme does not know another theme.** Neither imports from the other; the shell reaches a frame by message only.
- **The app screen's markup is shared.** To make a theme possible, change its styles or fill a slot; a change to the markup is made for all themes at once.
- **Shell motion goes through `src/motion/`.** Durations, curves, and the swing are named there as in `DESIGN.md`. No component calls GSAP with numbers of its own.
- **WebGL is always the second drawing.** The DOM or a still is there first, is what assistive technology reads, and stays when WebGL fails.
- **Untrusted values fall back in silence.** Parsers never throw and never pass on what they did not recognise (`docs/SECURITY.md`, Input Validation).
- **Motion runs on both views.** The frame calls a theme's `start(root)` on the landing page and on the application screen: `motion.js` guards every part it reaches for.
- **A measure of text is given in rem, not in ch.** `ch` changes when the typeface arrives, and the line rewraps.
- **Names.** A folder or file is named by the term of `GLOSSARY.md`; a theme's slug is its name in lower case with hyphens.

## Agent skills

### Domain docs

Single-context: one `GLOSSARY.md` at the repository root. See `docs/agents/domain.md`.
