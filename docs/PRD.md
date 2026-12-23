# PRD — Rupa

<!-- The PRD owns the "what" and the "why". Technology choices live in ARCHITECTURE.md; look and brand live in DESIGN.md. -->

Terms follow [GLOSSARY.md](../GLOSSARY.md).

## Background

A person who builds an application with a coding agent has to describe how it should look. Most cannot: they write "modern" or "elegant", the agent reads those words differently each time, and the result looks like every other generated page. Choosing a look first needs a place to see complete looks, and carrying it over needs exact values and rules, which few people can write.

Products that come close solve one half each: they re-skin one shared page, so every look feels alike, or they show pages made per style that cannot be altered. Motion is the thinnest part of all of them. The comparison is in [research/existing-theme-galleries.md](research/existing-theme-galleries.md).

Rupa shows complete themes, lets a visitor alter one live, and hands over a prompt from which a coding agent rebuilds it almost 1:1.

## Goals

1. A visitor finds a theme that fits, among 15 that are clearly different from one another.
2. A visitor makes a theme their own with six settings and cannot break its character.
3. A visitor takes the look away in one press, without writing a word about visual direction.
4. What a coding agent builds from the prompt has the look and feel of the frame, almost 1:1: colour, type, shape, depth, composition, motion, and the object. The content is the user's own.
5. Using Rupa is itself memorable: it moves, answers every action, and looks like nothing else.

## Non-Goals

- Accounts, sign-in, or anything stored on a server.
- Themes made or uploaded by visitors, voting, or comments.
- Native mobile applications, slides, or print.
- A promise of 1:1 in AI builders such as v0 or Lovable. The prompt may be pasted there.
- Generating anything with AI inside Rupa.
- Editing single components, free CSS, or more than the six settings.
- Interface languages other than English.

## User Personas

### Dimas, who builds alone with an agent

Has a product idea and Claude Code, Cursor, or Codex, and no designer. Wants an application that does not look generated. Held back because he cannot name what he likes, and each new session drifts from the look of the last.

### Mara, who delivers for clients

A freelance developer. Wants to show a client three directions within an hour and build the chosen one faithfully. Held back by the days it takes to turn a reference into tokens, components, and motion.

### Kenji, who knows what he wants

A designer who codes. Wants a solid base for a known style, altered to a brand's accent and type. Held back by galleries that only offer colour swaps.

## Functional Requirements

| ID | Requirement | Persona | Priority |
| --- | --- | --- | --- |
| FR-01 | The rail shows every theme as a panel with its still, name, and mood. It moves by drag, swipe, wheel, and arrow keys, and a panel opens the theme's fitting room | All | Must |
| FR-02 | The gallery switches between the rail and the wall, and the browser remembers the choice | Mara, Kenji | Must |
| FR-03 | Search finds themes as the visitor types, by name, by the other names of a style (such as "wabi-sabi" or "outrun"), by mood, and by trait (such as "serif", "neon", "paper") | All | Must |
| FR-04 | Filters narrow the gallery by mood, by tone (light or dark, as the theme hangs there: its default cut), and by what it is best for (marketing, product, portfolio, commerce, events; two or three of them per theme). No label matches every theme. They combine with each other and with search, show how many themes match, clear in one press, and stand in the address | All | Must |
| FR-05 | "Pick for me" sends the rail running and stops it at one theme among those that match | Dimas | Should |
| FR-06 | When nothing matches, the gallery says so and offers to clear the search and filters | All | Must |
| FR-07 | Every theme has a fitting room at an address of its own, whose frame shows the landing and the app screen. The landing is composed for that theme alone. The app screen has the same content in every theme, so themes can be compared | All | Must |
| FR-08 | The frame switches between laptop and phone width, and opens at full size in a tab of its own | Mara, Kenji | Must |
| FR-09 | Alterations offers exactly six settings: accent (any colour), base tone, type, corners, density, and motion (3 or 4 options each). Light and dark are options of base tone where the theme carries both | All | Must |
| FR-10 | A changed setting shows in the frame at once, without a reload and without losing the scroll position | All | Must |
| FR-11 | A theme may lock a setting that would break its character. A lock is visible and says why. At most two settings of a theme are locked | All | Must |
| FR-12 | Whatever accent is chosen, text and controls in the theme keep the contrast of NFR-04 without the visitor doing anything | Dimas | Must |
| FR-13 | One setting, or all of them, returns to the default cut in one press | All | Must |
| FR-14 | The browser keeps one fitting per theme and restores it on return. The gallery marks themes that have one | Mara | Must |
| FR-15 | "Copy link" gives an address that opens the same fitting for someone else | Mara | Must |
| FR-16 | The fitting room leads to the previous and the next theme, within the current search and filters | All | Should |
| FR-17 | Every prompt follows one standard (The prompt, below) | All | Must |
| FR-18 | The pattern sheet shows the whole prompt beside the frame, follows the settings live, and marks the lines the visitor's settings changed | Kenji | Must |
| FR-19 | "Copy prompt" is the main action of the fitting room, reachable at any time, and confirms what to do next. When the browser refuses the clipboard, the text is selected for copying by hand | All | Must |
| FR-20 | "Download DESIGN.md" gives the design document as a file | Mara, Kenji | Must |
| FR-21 | Every theme carries one object on its landing, as listed in [research/theme-styles.md](research/theme-styles.md). The prompt holds its source with the shape apart from the finish, and a sentence the user can give their agent to swap the shape | All | Must |
| FR-22 | The gallery opens with the 15 themes of [research/theme-styles.md](research/theme-styles.md). Each follows the practice recorded there and carries the idea of our own named there | All | Must |
| FR-23 | A frame shows nothing the prompt cannot carry as text: no photograph, no model file, no picture. Imagery is type, CSS, SVG, or code, and every typeface is on Google Fonts under an open licence. The one exception is the still of the object, a picture of what the object's own code draws, shown until the object runs | All | Must |
| FR-24 | The shell has the modes Day, Evening, and System; System is the default, and the browser remembers a choice | All | Must |
| FR-25 | The home page explains in three steps how Rupa works: try it on, alter it, take the pattern | Dimas | Must |
| FR-26 | An unknown address shows a page of its own that leads back to the gallery | All | Must |
| FR-27 | A visible link leads to the contact section of the main application, `https://piloo.site/#contacts`, to report a problem (the workspace's STACK.md, Public use) | All | Must |

### The prompt

One document, written in English, in this order. The parts from Overview to Do's and Don'ts are the design document and follow the section order of the [DESIGN.md format](https://github.com/google-labs-code/design.md).

1. **Task.** Read the project's stack first; save the design document as `DESIGN.md` at the root of the project, so later sessions keep the look; build with it; ask nothing the document answers. No framework is imposed.
2. **Tokens.** The exact values of the fitting, light and dark where the theme has both: colours, type, spacing, corners, borders, shadows, motion.
3. **Overview.** The character of the theme, what it is, and what it is not.
4. **Colors, Typography, Layout, Elevation, Shapes.** How the tokens are applied, with the composition of the landing and of the app screen, in measures, at laptop, tablet, and phone width.
5. **Motion.** Every movement: its trigger, what moves, distance, duration, easing, order, and its reduced form.
6. **Voice.** How the interface speaks, briefly.
7. **Components.** A recipe for each: navigation, button, link, input, select, checkbox, switch, tabs, card, figure, chart, table, status, dialog, toast, empty state, footer; each with its states.
8. **The object.** Its source, its still form, and how to swap the shape.
9. **Do's and Don'ts.** What keeps the theme itself, and the mistakes agents make with it.
10. **Build order and checklist.** The order to build in, and at least 20 checks with a yes or no answer that the agent runs before it says it is done.

## Non-Functional Requirements

| ID | Requirement | Measure |
| --- | --- | --- |
| NFR-01 | Performance | The Quality bar of the workspace's `STACK.md`, on the home page and on all 15 fitting rooms, frame included |
| NFR-02 | Settings feel immediate | A changed setting is painted in the frame within 100 ms on a laptop and 200 ms on a phone |
| NFR-03 | Motion is smooth | Dragging the rail holds 60 frames per second on the PO's laptop and phone. A device that cannot hold 45 gets the lighter form of the effect by itself |
| NFR-04 | Accessibility | WCAG 2.2 level AA for the shell and for both views of every theme at its default cut; no serious or critical finding by axe in `test:e2e`; every action works by keyboard |
| NFR-05 | Fidelity | In a fidelity check of one theme, at least 90% of the prompt's checklist holds, and the PO finds the two side by side to be the same theme. The other 14 are taken to hold too, because their prompts are made by the same engine to the same standard, which the theme contract tests prove for each |
| NFR-06 | Prompt size | At most 75,000 characters, about 20,000 tokens |
| NFR-07 | Browsers | The latest two versions of Chrome, Edge, Firefox, and Safari. Without WebGL every feature works, with stills in place of live 3D |
| NFR-08 | Privacy | No account, no cookie, no tracking, no request to another party from the shell or a frame |
| NFR-09 | Language and money | The interface is in English. The application earns nothing: no payments and no advertisements |

## Success Metrics

Rupa tracks nobody, so these are measured by trying, not by counting visitors.

- Fidelity: NFR-05 holds at the first release, and a theme a user reports as different from its frame is treated as a bug of its prompt.
- Speed to value: someone who has never seen Rupa copies the prompt of an altered theme within two minutes, without help.
- Difference: shown the app screens of the 15 themes without their names, a person tells every pair apart.
- Impression: the PO would show it to a stranger unprompted.

## Release Scope

`v1.0.0` holds every requirement above, FR-01 to FR-27.

Deferred, without a date: Editorial as the first added theme, more themes in small sets, a link preview picture per theme, several saved fittings per theme.
